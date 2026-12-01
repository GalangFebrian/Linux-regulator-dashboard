import { getPool } from "@/lib/db";
import crypto from "crypto";

export interface SicrContagionKpiData {
  eadStage1: number;
  eadStage2: number;
  totalPortfolio: number;
  totalContagion: number;
  totalS2Prev: number;
  s3LeakCount: number;
  migrationRate: number;
}

export interface SicrContagionTableItem {
  cif: string;
  namaNasabah: string;
  eadS2Asli: number;
  eadS1Tertular: number;
  eadS2Final: number;
  alasanTrigger: string;
}

export interface SicrContagionData {
  kpi: SicrContagionKpiData;
  tableData: SicrContagionTableItem[];
  auditSignature: string;
  namaBank: string;
  theme?: any;
}

export async function getSicrContagionData(
  periode: string,
  branch: string = "KONSOLIDASI NASIONAL"
): Promise<SicrContagionData> {
  const defaultFallback: SicrContagionData = {
    kpi: {
      eadStage1: 0,
      eadStage2: 0,
      totalPortfolio: 0,
      totalContagion: 0,
      totalS2Prev: 0,
      s3LeakCount: 0,
      migrationRate: 0,
    },
    tableData: [],
    auditSignature: "",
    namaBank: "PT MADANI INTELSYSDATA",
  };

  const pool = await getPool();

  let theme = null;
  try {
    const qTheme = await pool.query(`
      select
        id, theme_name, is_active, color_bg_header, color_text_primary,
        color_text_muted, color_bg_box, color_border, color_accent, updated_at
      from ref_dashboard_theme
      where is_active = true
    `);
    if (qTheme.rows.length > 0) {
      theme = qTheme.rows[0];
    }
  } catch (e) {
    console.error("Failed to fetch theme:", e);
  }

  let activePeriode = periode;
  if (!activePeriode) {
    try {
      const qPeriode = await pool.query(
        `select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`
      );
      if (qPeriode.rows.length > 0 && qPeriode.rows[0].datenow) {
        activePeriode = String(qPeriode.rows[0].datenow);
      }
    } catch (e) {
      console.error("Failed to fetch default periode:", e);
    }
  }
  if (!activePeriode) {
    activePeriode = "2025-12-31";
  }

  let kpiData = defaultFallback.kpi;
  let fetchedTableData: SicrContagionTableItem[] = [];
  const s3LeakCount = 0;

  try {
    const query = `
      with basedate as (
        select
          cast($1 as date) as tgl_sekarang,
          (date_trunc('month', cast($1 as date)) - interval '1 day')::date as tgl_lalu
      ),
      kreditbulansekarang as (
        select a.*
        from kredit a
        cross join basedate b
        where a.kondisi = '00' and a.tanggal_laporan = b.tgl_sekarang
      ),
      kreditbulanlalu as (
        select a.*
        from kredit a
        cross join basedate b
        where a.kondisi = '00' and a.tanggal_laporan = b.tgl_lalu
      ),
      migrasi as (
        select
          a.cif,
          a.nomor_rekening,
          b.stage as stage_bulanlalu,
          a.stage as stage_bulansekarang
        from kreditbulansekarang a
        inner join kreditbulanlalu b on a.nomor_rekening = b.nomor_rekening
        where b.stage = '1' and a.stage = '2'
      ),
      hasil_akhir as (
        select
          a.nomor_rekening,
          a.cif,
          a.nama_debitur,
          case when c.nomor_rekening is not null then a.baki_debet else 0 end as ead_s2_asli,
          case when c.nomor_rekening is null then a.baki_debet else 0 end as ead_s1_tertular,
          a.baki_debet as ead_s2_final,
          case when c.nomor_rekening is not null then
            case
              when a.keterangan_sicr is not null and a.dpd is not null then concat(a.keterangan_sicr, ', Tunggakan ', a.dpd, ' Hari')
              when a.keterangan_sicr is not null and a.dpd is null then a.keterangan_sicr
              when a.keterangan_sicr is null and a.dpd is not null then concat('Tunggakan ', a.dpd, ' Hari')
            end
          end as alasan_triger_sicr
        from kreditbulansekarang a
        inner join (select distinct cif from migrasi) b on a.cif = b.cif
        left join migrasi c on a.nomor_rekening = c.nomor_rekening
      ),
      summary_migration as (
        select
          coalesce(sum(case when b.nomor_rekening is null and a.stage = '1' then a.baki_debet end), 0) as stage1_final,
          coalesce(sum(case when a.stage = '2' then coalesce(b.ead_s2_asli, a.baki_debet) end), 0) as stage2_asli,
          coalesce(sum(b.ead_s1_tertular), 0) as stage2_hasilcontagion
        from kreditbulansekarang a
        left join hasil_akhir b on a.nomor_rekening = b.nomor_rekening
      ),
      summary_rate as (
        select
          coalesce(
            ((coalesce(sum(case when c.stage = '2' then 1 else 0 end), 0) - coalesce(max(p.jml_s2_lalu), 0))::double precision
              / nullif(max(p.jml_s2_lalu), 0)) * 100.0,
            0
          ) as migrationrate
        from kreditbulansekarang c
        cross join (select count(*)::bigint as jml_s2_lalu from kreditbulanlalu where stage = '2') p
      ),
      detail_cif as (
        select
          cif,
          nama_debitur,
          coalesce(sum(ead_s2_asli), 0) as ead_s2_asli,
          coalesce(sum(ead_s1_tertular), 0) as ead_s1_tertular,
          coalesce(sum(ead_s2_final), 0) as ead_s2_final,
          string_agg(alasan_triger_sicr, ', ') as alasan_triger_sicr
        from hasil_akhir
        group by cif, nama_debitur
      )
      select
        to_char(bd.tgl_sekarang, 'YYYY-MM-DD') as tanggal_laporan,
        d.cif,
        d.nama_debitur,
        d.ead_s2_asli,
        d.ead_s1_tertular,
        d.ead_s2_final,
        d.alasan_triger_sicr,
        (m.stage1_final + m.stage2_hasilcontagion) as stage1_asli,
        m.stage2_hasilcontagion as contagion,
        m.stage1_final as stage1_final,
        m.stage2_asli as stage2_asli,
        m.stage2_hasilcontagion as stage2_hasilcontagion,
        (m.stage2_asli + m.stage2_hasilcontagion) as stage2_final,
        r.migrationrate
      from basedate bd
      cross join summary_migration m
      cross join summary_rate r
      left join detail_cif d on true
      order by d.cif asc
    `;

    const qData = await pool.query(query, [activePeriode]);

    if (qData.rows && qData.rows.length > 0) {
      const row = qData.rows[0];
      const s1Final = Number(row.stage1_final) || 0;
      const s2Asli = Number(row.stage2_asli) || 0;
      const s2Contagion = Number(row.stage2_hasilcontagion) || 0;
      const fetchedMigrationRate = Number(row.migrationrate) || 0;

      if (s1Final > 0 || s2Asli > 0 || s2Contagion > 0) {
        kpiData = {
          eadStage1: s1Final,
          eadStage2: s2Asli + s2Contagion,
          totalPortfolio: s1Final + s2Asli + s2Contagion,
          totalContagion: s2Contagion,
          totalS2Prev: 0,
          s3LeakCount: 0,
          migrationRate: fetchedMigrationRate,
        };
      }

      fetchedTableData = qData.rows
        .filter((r: any) => r.cif !== null && r.cif !== undefined)
        .map((r: any) => ({
          cif: String(r.cif || "-"),
          namaNasabah: String(r.nama_debitur || "-"),
          eadS2Asli: Number(r.ead_s2_asli) || 0,
          eadS1Tertular: Number(r.ead_s1_tertular) || 0,
          eadS2Final: Number(r.ead_s2_final) || 0,
          alasanTrigger: String(r.alasan_triger_sicr || "-"),
        }));
    }

    if (s3LeakCount > 0) {
      console.warn(
        "KOREKSI GAGAL: Terdeteksi CIF Stage 3. Modul Contagion ini eksklusif untuk Stage 1 dan Stage 2."
      );
    }
  } catch (err) {
    console.error("Failed to fetch SICR Contagion data, using fallback:", err);
  }

  const auditPayload = `SICR-${activePeriode}-S1${kpiData.eadStage1}-S2${kpiData.eadStage2}-CONT${kpiData.totalContagion}`;
  const auditSignature = crypto
    .createHash("sha3-256")
    .update(auditPayload)
    .digest("hex")
    .toUpperCase();

  let namaBank = "PT MADANI INTELSYSDATA"; // Fallback
  try {
    const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
      namaBank = String(qBank.rows[0].keterangan);
    }
  } catch (e) {}

  return {
    kpi: kpiData,
    tableData: fetchedTableData,
    auditSignature,
    namaBank,
    theme,
  };
}

export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `
      select * from ref_dashboard_theme where is_active = true
    `;
    const result = await pool.query(query);
    if (result.rows && result.rows.length > 0) {
      return result.rows[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}
