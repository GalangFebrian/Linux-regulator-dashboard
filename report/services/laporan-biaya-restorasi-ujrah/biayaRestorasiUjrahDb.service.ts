import { getPool } from "@/lib/db";
import { ReportBiayaRestorasiUjrahData } from "@/report/types/laporan-biaya-restorasi-ujrah/biayaRestorasiUjrah";

export async function getLaporanBiayaRestorasiUjrahFromDB(): Promise<ReportBiayaRestorasiUjrahData> {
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
      tanggalPosisiData: "31 Juli 2026",
      tanggalCetak: "06 Agustus 2026",
      parameterThreshold: "Max Repair Cost Ratio = 40.0% terhadap Base NRV",
      wormSignature: "3f4a5b6c7d8e9-REPAIR-COST-EVAL-20260731",
    },
    kelayakanData: [
      {
        statusKelayakan: "1. LAYAK REPARASI (Ratio <= 40%)",
        jmlAset: 87,
        estimasiMaterial: 9250000000,
        estimasiUjrah: 4100000000,
        totalPotonganNrv: 13350000000,
        isScrap: false,
      },
      {
        statusKelayakan: "2. TIDAK LAYAK (Ratio > 40%)",
        jmlAset: 8,
        estimasiMaterial: 12000000000,
        estimasiUjrah: 3500000000,
        totalPotonganNrv: 36500000000,
        isScrap: true,
      }
    ],
    sampleAudit: {
      agunanId: "COL-VH-8821",
      jenisAset: "Kendaraan Niaga / Truk Ekspedisi (Ijarah)",
      kondisiFisik: "POOR (Tabrakan Berat)",
      baseNrvAgunan: 350000000,
      estimasiBiayaMaterial: 160000000,
      ujrahJasa: 45000000,
      totalEstimasiBiaya: 205000000,
      rasioPerbaikan: 58.57,
      statusEvaluasi: "[ TIDAK LAYAK / UNECONOMICAL TO REPAIR ] (> 40% Threshold)",
      tindakanEksekusi: "Biaya perbaikan Rp 205 juta dibatalkan. Nilai agunan langsung dipotong 80% karena masuk kategori rongsokan/scrap.",
      finalDeduction: 280000000
    }
  };
}
