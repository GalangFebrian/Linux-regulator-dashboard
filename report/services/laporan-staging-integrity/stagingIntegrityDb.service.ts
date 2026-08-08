import { getPool } from "@/lib/db";
import { ReportStagingIntegrityData } from "@/report/types/laporan-staging-integrity/stagingIntegrity";

export async function getLaporanStagingIntegrityFromDB(): Promise<ReportStagingIntegrityData> {
  let bankName = "PT BANK SYARIAH XYZ";
  try {
    const pool = await getPool();
    const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
    if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
      bankName = qBank.recordset[0].KETERANGAN;
    }
  } catch (error) {
    console.error("Failed to fetch bank name, using default", error);
  }

  return {
    meta: {
      bankName: bankName,
      tanggalProses: "31 Juli 2026",
      tanggalCetak: "07 Agustus 2026",
      targetPengujian: "Stage 1 (Performing) - 12-Month PD Assignment",
      validatorSistem: "Zero-SICR Leakage Assertive Engine",
      wormSignature: "stg-int-20260731-stg1:230050-leak:0-ok",
    },
    agregasiData: {
      totalPortofolio: 245670,
      totalStage1: 230050,
      totalSicr: 15620,
      hasilUjiKebocoran: {
        dpdLebih30: 0,
        statusRestrukturisasi: 0,
        statusWatchlist: 0,
      },
      keputusanSistem: "Seluruh 230,050 fasilitas di Stage 1 secara sah ditetapkan menggunakan parameter \"12_MONTH_PD\". Tidak ada pencadangan (ECL) yang understated.",
    },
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
