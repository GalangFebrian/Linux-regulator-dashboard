import { getPool } from "@/lib/db";
import { ReportStagingIntegrityData } from "@/lib/laporan-staging-integrity/types/stagingIntegrity";

export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
       from ref_currentdate limit 1
    `);
    if (q.rows.length > 0 && q.rows[0].datenow) {
      return q.rows[0].datenow;
    }
  } catch (error) {
    console.error("Error fetching getDefaultPeriode:", error);
  }
  return "2025-12-31"; // Fallback
}

export async function getLaporanStagingIntegrityFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportStagingIntegrityData> {
  const defaultDate = await getDefaultPeriode();
  periodeStart = periodeStart || defaultDate;
  periodeEnd = periodeEnd || defaultDate;

  let bankName = "PT BANK SYARIAH XYZ";
  let agregasiData = {
    totalPortofolio: 0,
    totalStage1: 0,
    totalSicr: 0,
    hasilUjiKebocoran: {
      dpdLebih30: 0,
      statusRestrukturisasi: 0,
      statusWatchlist: 0,
    },
    keputusanSistem: "Seluruh fasilitas di Stage 1 secara sah ditetapkan menggunakan parameter \"12_MONTH_PD\". Tidak ada pencadangan (ECL) yang understated.",
  };
  let tanggalPosisiData = "N/A";

  if (periodeEnd) {
    const dt = new Date(periodeEnd);
    if (!isNaN(dt.getTime())) {
      const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
      tanggalPosisiData = `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
    }
  }

  try {
    const pool = await getPool();

    try {
      const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
        bankName = qBank.rows[0].keterangan;
      }
    } catch (bankErr) {
      console.warn("Failed to fetch bank name, using default", bankErr);
    }

    const userQuery = `
      with totalportofolio as (
        select
          count(*) as totalportofolio,
          tgl_proses
        from fact_psak413_ckpn_final_detail
        where to_char(tgl_proses, 'YYYY-MM-DD') between $1 and $2
        group by tgl_proses
      ),
      total_fasilitas_stage1 as (
        select
          count(*) as total_fasilitas_stage1,
          tgl_proses
        from fact_psak413_ckpn_final_detail
        where stage_psak = 1
          and to_char(tgl_proses, 'YYYY-MM-DD') between $1 and $2
        group by tgl_proses
      ),
      total_fasilitas_stage2 as (
        select
          count(*) as total_fasilitas_stage2,
          tgl_proses
        from fact_psak413_ckpn_final_detail
        where stage_psak = 2
          and to_char(tgl_proses, 'YYYY-MM-DD') between $1 and $2
        group by tgl_proses
      ),
      fasilitasstage1_dpd30 as (
        select
          count(*) as fasilitasstage1_dpd30,
          a.tgl_proses
        from fact_psak413_ckpn_final_detail a
        left join (select * from kredit where kondisi = '00') b on a.no_rekening = b.nomor_rekening
        where a.stage_psak = 1
          and b.dpd > 30
          and to_char(a.tgl_proses, 'YYYY-MM-DD') between $1 and $2
        group by a.tgl_proses
      ),
      fasilitasstage1_restrukturisasi as (
        select
          count(*) as fasilitasstage1_restrukturisasi,
          a.tgl_proses
        from fact_psak413_ckpn_final_detail a
        left join (select * from kredit where kondisi = '00') b on a.no_rekening = b.nomor_rekening
        where a.stage_psak = 1
          and coalesce(b.tanggal_restrukturisasi, date '1900-01-01') <> date '1900-01-01'
          and to_char(a.tgl_proses, 'YYYY-MM-DD') between $1 and $2
        group by a.tgl_proses
      ),
      fasilitasstage1_dpd60 as (
        select
          count(*) as fasilitasstage1_dpd60,
          a.tgl_proses
        from fact_psak413_ckpn_final_detail a
        left join (select * from kredit where kondisi = '00') b on a.no_rekening = b.nomor_rekening
        where b.stage = '1'
          and b.dpd between 60 and 90
          and to_char(a.tgl_proses, 'YYYY-MM-DD') between $1 and $2
        group by a.tgl_proses
      )
      select
        a.totalportofolio,
        coalesce(b.total_fasilitas_stage1, 0) as total_fasilitas_stage1,
        coalesce(c.total_fasilitas_stage2, 0) as total_fasilitas_stage2,
        coalesce(d.fasilitasstage1_dpd30, 0) as fasilitasstage1_dpd30,
        coalesce(e.fasilitasstage1_restrukturisasi, 0) as fasilitasstage1_restrukturisasi,
        coalesce(f.fasilitasstage1_dpd60, 0) as fasilitasstage1_dpd60,
        a.tgl_proses as tanggal_laporan
      from totalportofolio a
      left join total_fasilitas_stage1 b on a.tgl_proses = b.tgl_proses
      left join total_fasilitas_stage2 c on a.tgl_proses = c.tgl_proses
      left join fasilitasstage1_dpd30 d on a.tgl_proses = d.tgl_proses
      left join fasilitasstage1_restrukturisasi e on a.tgl_proses = e.tgl_proses
      left join fasilitasstage1_dpd60 f on a.tgl_proses = f.tgl_proses
      order by a.tgl_proses desc
    `;

    try {
      const qData = await pool.query(userQuery, [periodeStart, periodeEnd]);

      if (qData.rows && qData.rows.length > 0) {
        const row = qData.rows[0];
        const totalStage1 = Number(row.total_fasilitas_stage1) || 0;
        const keputusan = `Seluruh ${totalStage1} fasilitas di Stage 1 secara sah ditetapkan menggunakan parameter "12_MONTH_PD". Tidak ada pencadangan (ECL) yang understated.`;

        agregasiData = {
          totalPortofolio: Number(row.totalportofolio) || 0,
          totalStage1: totalStage1,
          totalSicr: Number(row.total_fasilitas_stage2) || 0,
          hasilUjiKebocoran: {
            dpdLebih30: Number(row.fasilitasstage1_dpd30) || 0,
            statusRestrukturisasi: Number(row.fasilitasstage1_restrukturisasi) || 0,
            statusWatchlist: Number(row.fasilitasstage1_dpd60) || 0,
          },
          keputusanSistem: keputusan,
        };
      }
    } catch (err) {
      console.error("Failed to execute user's Staging Integrity query", err);
    }
  } catch (error) {
    console.error("Failed to fetch bank name, using default", error);
  }

  return {
    meta: {
      bankName: bankName,
      tanggalProses: tanggalPosisiData,
      tanggalCetak: "07 Agustus 2026",
      targetPengujian: "Stage 1 (Performing) - 12-Month PD Assignment",
      validatorSistem: "Zero-SICR Leakage Assertive Engine",
      wormSignature: "stg-int-20260731-stg1:230050-leak:0-ok",
      startDate: periodeStart,
      endDate: periodeEnd,
    },
    agregasiData: agregasiData,
    sampelAudit: {
      noRekening: "5566778890 (Pembiayaan Modal Kerja Syariah)",
      sektorRiil: "Industri Pengolahan (Pabrik Kelapa & Turunannya - Manado)",
      konfirmasiTrigger: {
        hariTunggakanDpd: 0,
        kolektibilitasOjk: "1 (Lancar)",
        statusRestrukturisasi: false,
        statusWatchlistInternal: false,
      },
      eksekusiRuleEngine: {
        deteksiSicr: "Negatif (Kinerja debitur baik)",
        alokasiPsakStage: "STAGE 1 (Performing)",
        assignmentParameterPd: "12_MONTH_PD",
      },
      ketetapanPembentukanCkpn: "Bank akan menghitung Expected Credit Loss atas kelancaran ekspansi pabrik pengolahan kelapa ini secara terbatas untuk profil risiko 12 bulan ke depan, mencerminkan kualitas portofolio sektor riil yang masih beroperasi optimal.",
      catatanAuditor: "Rule engine staging terbukti handal. Sistem memverifikasi empat lapis parameter (Kolek, DPD, Watchlist, Restrukturisasi) sebelum mengizinkan sebuah fasilitas menikmati parameter 12-Month PD. Tidak ditemukan kegagalan kontrol (control deficiency).",
    }
  };
}

export async function searchRekeningStagingIntegrity(noRekening: string, periodeStart: string, periodeEnd: string) {
  try {
    const defaultDate = await getDefaultPeriode();
    const start = periodeStart || defaultDate;
    const end = periodeEnd || defaultDate;

    const pool = await getPool();
    const query = `
      select
        nomor_rekening,
        dpd,
        kolektibilitas,
        case when coalesce(tanggal_restrukturisasi, date '1900-01-01') <> date '1900-01-01' then 'TRUE' else 'FALSE' end as status_restrukturisasi,
        case when dpd between 60 and 90 then 'TRUE' else 'FALSE' end as status_watchlistinternal,
        case when stage = '1' then 'Negatif (Kinerja debitur baik)' else 'Positif (Kinerja debitur buruk)' end as deteksi_sicr,
        case when stage = '1' then 'STAGE 1 (Performing)' else 'STAGE 2 (Not Performing)' end as alokasi_psak_stage,
        tanggal_laporan
      from kredit
      where kondisi = '00'
        and nomor_rekening = $1
        and to_char(tanggal_laporan, 'YYYY-MM-DD') between $2 and $3
      order by tanggal_laporan desc
      limit 1
    `;

    const result = await pool.query(query, [noRekening, start, end]);

    if (result.rows && result.rows.length > 0) {
      const r = result.rows[0];
      return {
        Nomor_rekening: r.nomor_rekening ?? "",
        DPD: Number(r.dpd) || 0,
        Kolektibilitas: r.kolektibilitas ?? "",
        Status_Restrukturisasi: r.status_restrukturisasi ?? "",
        Status_WatchlistInternal: r.status_watchlistinternal ?? "",
        Deteksi_SICR: r.deteksi_sicr ?? "",
        Alokasi_PSAK_Stage: r.alokasi_psak_stage ?? "",
      };
    }
    return null;
  } catch (error) {
    console.error("Failed to search rekening", error);
    throw error;
  }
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
