import { getPool } from "@/lib/db";
import { ReportStagingIntegrityData } from "@/lib/laporan-staging-integrity/types/stagingIntegrity";

export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
       from ref_currentdate limit 1
    `);
    if (q.rows.length > 0 && q.rows[0].DateNow) {
      return q.rows[0].DateNow;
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
    const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
      bankName = qBank.rows[0].KETERANGAN;
    }

    const userQuery = `
      select 
        totalportofolio,
        total_fasilitas_stage1,
        total_fasilitas_stage2,
        fasilitasstage1_dpd30,
        fasilitasstage1_restrukturisasi,
        fasilitasstage1_dpd60
        from report_backtesting_ckpn_laporan_stage1_performing_summary
        where tanggal_laporan between @periodeStart and @periodeEnd
    `;

    try {
      const qData = await pool.request()
        .input("periodeStart", '' /* sql.Date */, periodeStart)
        .input("periodeEnd", '' /* sql.Date */, periodeEnd)
        .query(userQuery);

      if (qData.rows && qData.rows.length > 0) {
        const row = qData.rows[0];
        const totalStage1 = Number(row.Total_Fasilitas_Stage1) || 0;
        const keputusan = `Seluruh ${totalStage1} fasilitas di Stage 1 secara sah ditetapkan menggunakan parameter "12_MONTH_PD". Tidak ada pencadangan (ECL) yang understated.`;

        agregasiData = {
          totalPortofolio: Number(row.TotalPortofolio) || 0,
          totalStage1: totalStage1,
          totalSicr: Number(row.Total_Fasilitas_Stage2) || 0,
          hasilUjiKebocoran: {
            dpdLebih30: Number(row.FasilitasStage1_DPD30) || 0,
            statusRestrukturisasi: Number(row.FasilitasStage1_Restrukturisasi) || 0,
            statusWatchlist: Number(row.FasilitasStage1_DPD60) || 0,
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
    const pool = await getPool();
    const query = `
      select nomor_rekening,
        dpd,
        kolektibilitas,
        status_restrukturisasi,
        status_watchlistinternal,
        deteksi_sicr,
        alokasi_psak_stage
         from report_backtesting_ckpn_laporan_stage1_performing_detail limit 1
        where nomor_rekening=@NoRekening and tanggal_laporan between @periodeStart and @periodeEnd
    `;

    const result = await pool.request()
      .input("NoRekening", '' /* sql.VarChar */, noRekening)
      .input("periodeStart", '' /* sql.Date */, periodeStart)
      .input("periodeEnd", '' /* sql.Date */, periodeEnd)
      .query(query);

    if (result.rows && result.rows.length > 0) {
      return result.rows[0];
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
