import { getPool } from "@/lib/db";
import { ReportBiayaRestorasiUjrahData } from "@/lib/laporan-biaya-restorasi-ujrah/types/biayaRestorasiUjrah";
import sql from "mssql";

export async function getLaporanBiayaRestorasiUjrahFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportBiayaRestorasiUjrahData> {
  const pool = await getPool();

  const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT BANK SYARIAH XYZ";

  let start = periodeStart;
  let end = periodeEnd;

  if (!start || !end) {
    const qDefault = await pool.request().query(`
      SELECT MAX(b.Tanggal_Laporan) as maxDate 
      FROM tr_lgd_asset_inspection_trigger a
      LEFT JOIN Source_LGD_Collateral_Recovery b on a.no_rekening = b.Nomor_rekening and a.no_agunan = b.Kode_RegisterAgunan
    `);

    if (qDefault.recordset.length > 0 && qDefault.recordset[0].maxDate) {
      const dbMaxDate = new Date(qDefault.recordset[0].maxDate);
      start = dbMaxDate.toISOString().split("T")[0];
      end = start;
    } else {
      start = "2026-07-31";
      end = "2026-07-31";
    }
  }

  const userQuery = `
    select Status_KelayakanPerbaikan, COUNT(Kode_RegisterAgunan) as Jml_Aset
    ,SUM(Estimasi_Material) Estimasi_Material
    ,SUM(Estimasi_UjrahJasa) Estimasi_UjrahJasa
    ,SUM(Estimasi_Material+Estimasi_UjrahJasa) Total_Potongan
    from (
      select 
      Kode_RegisterAgunan
      ,Nominal_Biaya  as Estimasi_UjrahJasa
      ,0 as Estimasi_Material -- Konfirmasi
      ,CASE 
           WHEN Nilai_Agunan <= 0 THEN 1.0000 
           ELSE ROUND((Nominal_Biaya) / Nilai_Agunan, 4) 
      END AS repair_to_nrv_ratio
      ,CASE 
              WHEN (CASE  WHEN Nilai_Agunan <= 0 THEN 1.0000  ELSE ROUND((Nominal_Biaya) / Nilai_Agunan, 4)  END) <= 0.4000 THEN 'Layak Reparasi'
              ELSE 'Tidak Layak'
          END AS Status_KelayakanPerbaikan
      ,b.Tanggal_Laporan
      from tr_lgd_asset_inspection_trigger A
      left join Source_LGD_Collateral_Recovery B on a.no_rekening = b.Nomor_rekening and a.no_agunan = b.Kode_RegisterAgunan
      where b.Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd
    )Z group by Status_KelayakanPerbaikan
  `;

  const qData = await pool.request()
    .input("periodeStart", sql.VarChar, start)
    .input("periodeEnd", sql.VarChar, end)
    .query(userQuery);

  const kelayakanData = qData.recordset.map(row => ({
    statusKelayakan: row.Status_KelayakanPerbaikan || "-",
    jmlAset: row.Jml_Aset || 0,
    estimasiMaterial: row.Estimasi_Material || 0,
    estimasiUjrah: row.Estimasi_UjrahJasa || 0,
    totalPotonganNrv: row.Total_Potongan || 0,
    isScrap: (row.Status_KelayakanPerbaikan || "").toLowerCase().includes("tidak layak")
  }));

  return {
    meta: {
      bankName: bankName,
      tanggalPosisiData: start,
      tanggalCetak: new Date().toISOString().split("T")[0],
      parameterThreshold: "Max Repair Cost Ratio = 40.0% terhadap Base NRV",
      wormSignature: "3f4a5b6c7d8e9-REPAIR-COST-EVAL-20260731",
      startDate: start,
      endDate: end,
    },
    kelayakanData: kelayakanData,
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
