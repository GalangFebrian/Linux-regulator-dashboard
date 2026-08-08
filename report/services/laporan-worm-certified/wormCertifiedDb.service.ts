import { getPool } from "@/lib/db";
import { ReportWormCertifiedData } from "@/report/types/laporan-worm-certified/wormCertified";

export async function getLaporanWormCertifiedFromDB(): Promise<ReportWormCertifiedData> {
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
      tanggalCutOffEod: "31 Juli 2026",
      tanggalSertifikasi: "07 Agustus 2026, 10:35 WIB",
      tujuanPublikasi: "KAP Big Four & Dewan Pengawas Syariah (DPS)",
      sistemGenerator: "Arsitektur PT Madani Intelsysdata",
      wormHash: "1B3E9C8A7F6D5B4A3C2B1A0F9E8D7C6B5A4B3C2D1E0F9A8B7C6D5E4F3A2B1C0", // Mock hash based on the python generation
    },
    metrikData: {
      totalFasilitasPembiayaan: 245670,
      totalUltimateEad: 35665480000000.00,
      totalCkpnFinal: 1209040000000.00,
    },
    aturanVerifikasi: "Auditor independen dapat merekonstruksi dan memverifikasi keaslian Hash Signature ini dengan melakukan hashing SHA-256 terhadap string gabungan berikut:\n\nWORM-CERT-[TGL]-[TOTAL_FAS]-[TOTAL_EAD]-[TOTAL_CKPN]-SYARIAH-LOCK\n\nJika hash yang dihasilkan oleh sistem pengujian Auditor berbeda dengan Hash Signature di atas, maka dapat dipastikan telah terjadi insiden Data Tampering (Manipulasi Database) pasca eksekusi EOD.",
  };
}
