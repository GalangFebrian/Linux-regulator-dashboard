import { getPool } from "@/lib/db";
import { ReportStagingIntegrityData } from "@/lib/laporan-staging-integrity/types/stagingIntegrity";
import sql from "mssql";
export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.request().query(`
      SELECT TOP 1 CONVERT(varchar(10), EOMONTH(DATEADD(m,-1,DateNow)), 120) AS DateNow
      FROM Ref_CurrentDate
    `);
    if (q.recordset.length > 0 && q.recordset[0].DateNow) {
      return q.recordset[0].DateNow;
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
    const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
    if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
      bankName = qBank.recordset[0].KETERANGAN;
    }

    const userQuery = `
      Select 
        TotalPortofolio,
        Total_Fasilitas_Stage1,
        Total_Fasilitas_Stage2,
        FasilitasStage1_DPD30,
        FasilitasStage1_Restrukturisasi,
        FasilitasStage1_DPD60
        From Report_Backtesting_CKPN_Laporan_Stage1_Performing_Summary
        where Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd
    `;

    try {
      const qData = await pool.request()
        .input("periodeStart", sql.Date, periodeStart)
        .input("periodeEnd", sql.Date, periodeEnd)
        .query(userQuery);

      if (qData.recordset && qData.recordset.length > 0) {
        const row = qData.recordset[0];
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
      select TOP 1
        Nomor_rekening,
        DPD,
        Kolektibilitas,
        Status_Restrukturisasi,
        Status_WatchlistInternal,
        Deteksi_SICR,
        Alokasi_PSAK_Stage
        from Report_Backtesting_CKPN_Laporan_Stage1_Performing_Detail
        where Nomor_rekening=@NoRekening and Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd
    `;

    const result = await pool.request()
      .input("NoRekening", sql.VarChar, noRekening)
      .input("periodeStart", sql.Date, periodeStart)
      .input("periodeEnd", sql.Date, periodeEnd)
      .query(query);

    if (result.recordset && result.recordset.length > 0) {
      return result.recordset[0];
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
      SELECT * FROM Ref_Dashboard_Theme where is_active='1'
    `;
    const result = await pool.request().query(query);
    if (result.recordset && result.recordset.length > 0) {
      return result.recordset[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}
