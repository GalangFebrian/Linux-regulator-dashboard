import { getPool } from "@/lib/db";
import { ReportKepatuhanSyariahData } from "@/report/types/laporan-kepatuhan-syariah/kepatuhanSyariah";

export async function getLaporanKepatuhanSyariahFromDB(): Promise<ReportKepatuhanSyariahData> {
  const pool = await getPool();

  // Fetch Bank Name from Ref_NamaBank
  const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT BANK SYARIAH XYZ";

  // Returning mock data combined with the dynamic bankName for now.
  return {
    meta: {
      bankName: bankName,
      tanggalPosisiData: "31 Juli 2026",
      tanggalCetak: "06 Agustus 2026",
      distribusi: "Direktur Manajemen Risiko, Dewan Pengawas Syariah (DPS)",
      wormSignature: "5d6e7f8a9b0c-DPS-ALERT-HALAL-CHECK-20260731",
    },
    data: [
      {
        statusKepatuhan: "1. HALAL",
        kategoriPelanggaran: "TIDAK ADA",
        jumlahAset: 142,
        inputNrv: 467500000000,
        penaltiSyariah: 0,
        cleansedNrv: 467500000000,
      },
      {
        statusKepatuhan: "2. NON-HALAL",
        kategoriPelanggaran: "KHAMR (Miras)",
        jumlahAset: 2,
        inputNrv: 1500000000,
        penaltiSyariah: 1500000000,
        cleansedNrv: 0,
      },
      {
        statusKepatuhan: "3. NON-HALAL",
        kategoriPelanggaran: "MAYSIR (Judi)",
        jumlahAset: 1,
        inputNrv: 670000000,
        penaltiSyariah: 670000000,
        cleansedNrv: 0,
      },
    ],
  };
}
