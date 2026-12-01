import { getPool } from "@/lib/db";
import { DashboardCKPNRekomenIntegrasiKomprehensifData } from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/types/ckpnRekomenIntegrasiKomprehensif";

export async function getCKPNRekomenIntegrasiKomprehensifData(params?: {
  periode?: string;
  segmen?: string;
  akad?: string;
}): Promise<DashboardCKPNRekomenIntegrasiKomprehensifData> {
  let namaBank = "PT. BANK JABAR BANTEN SYARIAH"; // Default
  let posisiData = "2025-12-31"; // Default
  let listSegmen: { id: string; name: string }[] = [];
  let listAkad: { id: string; name: string }[] = [];

  // Filters Setup
  let activePeriode = params?.periode || posisiData;
  const activeSegmen = params?.segmen || "ALL SEGMEN";
  const activeAkad = params?.akad || "ALL AKAD";

  let stage1Count = 0;
  let stage2Count = 0;

  // Variables for Section 1 Summary
  let totalCkpn = 0;
  let totalUltimateEad = 0;
  let expectedLossCoverageRatio = 0;
  let averagePd = 0;
  let projectedAvgLgd = 0;
  let sicrContagionImpact = 0;

  // Variables for Section 2 & 3
  const scatterData: any[] = [];
  const cifDetails: any[] = [];
  const akadMap: Record<string, number> = {};

  let theme = null;
  try {
    const pool = await getPool();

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

    // Fetch Bank Name
    const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
      namaBank = String(qBank.rows[0].keterangan);
    }

    // Fetch Posisi Data
    const qPosisi = await pool.query(
      `select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`
    );
    if (qPosisi.rows.length > 0 && qPosisi.rows[0].datenow) {
      posisiData = String(qPosisi.rows[0].datenow);
      activePeriode = params?.periode || posisiData;
    }

    // Fetch Segment
    const qSegmen = await pool.query(
      `select id, name from segment where kodeform = 'ECL' order by id asc`
    );
    if (qSegmen.rows.length > 0) {
      listSegmen = qSegmen.rows.map((row: any) => ({
        id: String(row.id),
        name: String(row.name || ""),
      }));
    }

    // Fetch Jenis Akad
    const qAkad = await pool.query(
      `select sandi, keterangan from ref_jenisakad where kodeform = 'Kredit' order by sandi asc`
    );
    if (qAkad.rows.length > 0) {
      listAkad = qAkad.rows.map((row: any) => ({
        id: String(row.sandi),
        name: String(row.keterangan || ""),
      }));
    }

    // Fetch Stage Data (Donut Chart)
    const stageParams: any[] = [activePeriode];
    let stageQuery = `
      select
        sum(coalesce(case when a.stage_psak = 1 then a.total_nominal_ckpn end, 0)) as stage1,
        sum(coalesce(case when a.stage_psak = 2 then a.total_nominal_ckpn end, 0)) as stage2
      from fact_psak413_ckpn_final_detail a
      ${activeAkad !== "ALL AKAD" ? "left join kredit b on a.no_rekening = b.nomor_rekening" : ""}
      where a.tgl_proses = cast($1 as date)
    `;

    if (activeSegmen !== "ALL SEGMEN") {
      stageParams.push(activeSegmen);
      stageQuery += ` and a.kode_segment = $${stageParams.length}`;
    }
    if (activeAkad !== "ALL AKAD") {
      stageParams.push(activeAkad);
      stageQuery += ` and b.jenis_akad = $${stageParams.length}`;
    }

    const qStage = await pool.query(stageQuery, stageParams);

    if (qStage.rows.length > 0) {
      stage1Count = Number(qStage.rows[0].stage1) || 0;
      stage2Count = Number(qStage.rows[0].stage2) || 0;
    }

    // Fetch Executive Summary Data
    const summaryParams: any[] = [activePeriode];
    let segmenParamIdx: number | null = null;
    let akadParamIdx: number | null = null;
    if (activeSegmen !== "ALL SEGMEN") {
      summaryParams.push(activeSegmen);
      segmenParamIdx = summaryParams.length;
    }
    if (activeAkad !== "ALL AKAD") {
      summaryParams.push(activeAkad);
      akadParamIdx = summaryParams.length;
    }

    const summaryQuery = `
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
        ${segmenParamIdx ? `and a.kode_segment = $${segmenParamIdx}` : ""}
        ${akadParamIdx ? `and a.jenis_akad = $${akadParamIdx}` : ""}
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
          a.stage as stage_bulansekarang,
          a.kode_segment,
          a.jenis_akad
        from kreditbulansekarang a
        inner join kreditbulanlalu b on a.nomor_rekening = b.nomor_rekening
        where b.stage = '1' and a.stage = '2'
      ),
      hasil_akhir as (
        select
          a.nomor_rekening,
          a.cif,
          a.nama_debitur,
          a.kode_segment,
          a.jenis_akad,
          case when c.nomor_rekening is not null then a.baki_debet else 0 end as ead_s2_asli,
          case when c.nomor_rekening is null then a.baki_debet else 0 end as ead_s1_tertular,
          a.baki_debet as ead_s2_final,
          case when c.nomor_rekening is not null then
            (case
              when a.keterangan_sicr is not null and a.dpd is not null then concat(a.keterangan_sicr, ', Tunggakan ', a.dpd, ' Hari')
              when a.keterangan_sicr is not null and a.dpd is null then a.keterangan_sicr
              when a.keterangan_sicr is null and a.dpd is not null then concat('Tunggakan ', a.dpd, ' Hari')
            end)
          end as alasan_triger_sicr
        from kreditbulansekarang a
        inner join (select distinct cif from migrasi) b on a.cif = b.cif
        left join migrasi c on a.nomor_rekening = c.nomor_rekening
      ),
      contagionn as (
        select
          kode_segment,
          jenis_akad,
          sum(ead_s1_tertular) as ead_s1_tertular
        from hasil_akhir
        group by kode_segment, jenis_akad
      ),
      detail as (
        select
          a.kode_segment as segment,
          b.jenis_akad,
          sum(coalesce(a.total_nominal_ckpn, 0)) as total_ckpn_absolut,
          sum(coalesce(a.ultimate_ead, 0)) as ultimate_ead,
          sum(coalesce(a.total_nominal_ckpn, 0)) / nullif(sum(coalesce(a.ultimate_ead, 0)), 0) * 100 as expected_loss,
          (sum(a.total_nominal_ckpn) / nullif(sum(a.ultimate_ead), 0) / nullif(avg(c.lgd), 0)) * 100 as average_pd,
          avg(c.lgd) * 100 as lgd,
          a.tgl_proses
        from fact_psak413_ckpn_final_detail a
        left join kredit b on a.no_rekening = b.nomor_rekening
        left join lgd_calculation_to_ecl c on b.kode_segment::varchar = c.segmen::varchar
        group by a.kode_segment, b.jenis_akad, a.tgl_proses
      ),
      hasil_akhir_semua as (
        select
          a.*,
          b.ead_s1_tertular
        from detail a
        inner join contagionn b on a.segment::varchar = b.kode_segment::varchar and a.jenis_akad = b.jenis_akad
      )
      select
        sum(total_ckpn_absolut) as total_ckpn_absolut,
        sum(ultimate_ead) as ultimate_ead,
        sum(expected_loss) as expected_loss,
        sum(average_pd) as average_pd,
        sum(lgd) as lgd,
        sum(ead_s1_tertular) as ead_s1_tertular
      from hasil_akhir_semua
      where tgl_proses = cast($1 as date)
      ${segmenParamIdx ? `and segment = $${segmenParamIdx}` : ""}
      ${akadParamIdx ? `and jenis_akad = $${akadParamIdx}` : ""}
    `;

    const qSummary = await pool.query(summaryQuery, summaryParams);

    if (qSummary.rows.length > 0) {
      const row = qSummary.rows[0];
      totalCkpn = Number(row.total_ckpn_absolut) || 0;
      totalUltimateEad = Number(row.ultimate_ead) || 0;
      expectedLossCoverageRatio = (Number(row.expected_loss) || 0) / 100;
      averagePd = (Number(row.average_pd) || 0) / 100;
      projectedAvgLgd = (Number(row.lgd) || 0) / 100;
      sicrContagionImpact = Number(row.ead_s1_tertular) || 0;
    }

    // Fetch CIF Drill-Through Data (DPD > 90)
    const cifParams: any[] = [activePeriode];
    let cifQuery = `
      select
        a.cif,
        a.nama_debitur,
        a.baki_debet,
        b.final_pd_rate as pd,
        c.lgd as lgd,
        b.total_nominal_ckpn as ecl_final,
        concat('Tunggakan ', a.dpd, ' Hari') as alasan,
        a.jenis_akad as akad
      from kredit a
      inner join fact_psak413_ckpn_final_detail b on a.nomor_rekening = b.no_rekening
      left join lgd_calculation_to_ecl c on b.kode_segment::varchar = c.segmen::varchar
      where a.dpd > 90 and a.tanggal_laporan = cast($1 as date)
    `;

    if (activeSegmen !== "ALL SEGMEN") {
      cifParams.push(activeSegmen);
      cifQuery += ` and a.kode_segment = $${cifParams.length}`;
    }
    if (activeAkad !== "ALL AKAD") {
      cifParams.push(activeAkad);
      cifQuery += ` and a.jenis_akad = $${cifParams.length}`;
    }

    const qCif = await pool.query(cifQuery, cifParams);

    qCif.rows.forEach((row: any) => {
      const ckpn = Number(row.ecl_final) || 0;
      const ead = Number(row.baki_debet) || 0;
      const pd = Number(row.pd) || 0;
      const lgd = Number(row.lgd) || 0;

      const isDanger = pd > 0.1 && lgd > 0.5;
      const riskQuadrant = isDanger
        ? "Kuadran Bahaya (PD>10%, LGD>50%)"
        : "Aman / Standar";

      scatterData.push({
        cif: row.cif,
        namaNasabah: row.nama_debitur,
        pd: pd,
        lgd: lgd,
        ultimateEad: ead,
        riskQuadrant: riskQuadrant,
      });

      cifDetails.push({
        cif: row.cif,
        namaNasabah: row.nama_debitur,
        ultimateEad: ead,
        pd: pd,
        lgd: lgd,
        ckpn: ckpn,
        alasanPindahS2: row.alasan || "N/A",
      });

      if (row.akad) {
        akadMap[row.akad] = (akadMap[row.akad] || 0) + ckpn;
      }
    });
  } catch (e) {
    console.error("Failed to fetch data from DB:", e);
  }

  const totalStageCount = stage1Count + stage2Count;
  const stageData = [
    {
      stage: "Stage 1 (Lancar)",
      ckpn: stage1Count,
      percentage: totalStageCount > 0 ? (stage1Count / totalStageCount) * 100 : 0,
    },
    {
      stage: "Stage 2 (Default)",
      ckpn: stage2Count,
      percentage: totalStageCount > 0 ? (stage2Count / totalStageCount) * 100 : 0,
    },
  ];

  const akadData = Object.keys(akadMap).map((akad) => ({
    akad: akad,
    ckpn: akadMap[akad],
  }));

  return {
    meta: {
      namaBank: namaBank,
      posisiData: posisiData,
      listSegmen: listSegmen,
      listAkad: listAkad,
      periode: activePeriode,
      segmen: activeSegmen,
      cabang: "ALL CABANG",
      jenisAkad: activeAkad,
    },
    summary: {
      totalCkpn,
      totalUltimateEad,
      expectedLossCoverageRatio,
      averagePd,
      projectedAvgLgd,
      sicrContagionImpact,
    },
    scatterData,
    stageData,
    akadData,
    cifDetails,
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
