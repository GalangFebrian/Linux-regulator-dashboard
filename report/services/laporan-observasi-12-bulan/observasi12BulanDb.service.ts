import { getPool } from "@/lib/db";
import { ReportObservasi12BulanData } from "@/report/types/laporan-observasi-12-bulan/observasi12Bulan";

export async function getLaporanObservasi12BulanFromDB(): Promise<ReportObservasi12BulanData> {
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
      modulSistem: "ECL / PSAK 413 Backtesting Engine",
      tanggalCetak: "05 Januari 2026, 09:10 WIB",
      tanggalSnapshot: "31 Desember 2024 (T0)",
      batasAkhirObservasi: "31 Desember 2025 (T0 + 12 Bulan)",
      segmenPortofolio: "Keseluruhan Portofolio",
      wormSignature: "e4r5t6y7-u8i9-o0p1-a2s3-d4f5g6h7j8k9",
    },
    populasiData: {
      totalRekeningAwal: 85430,
      totalExcluded: 3210,
      rincianExcluded: {
        pelunasanDipercepat: 3100,
        pembatalanFasilitas: 110,
      },
      totalValidBacktesting: 82220,
    },
    realisasiData: {
      totalNonDefault: 79620,
      persentaseNonDefault: 96.8,
      totalDefault: 2600,
      persentaseDefault: 3.2,
      rincianAlasanDefault: {
        hitDpd90: 2100,
        turunKolektibilitas: 500,
      }
    },
    pernyataanKepatuhan: "Sistem menyatakan bahwa seluruh 85,430 rekening telah dilakukan pemindaian hingga batas akhir tanggal observasi (31 Desember 2025). Data pada tabel 'tr_actual_default_tracking' telah dikunci dan siap digunakan oleh modul Statistik (Binomial Test & Hosmer-Lemeshow Test)."
  };
}
