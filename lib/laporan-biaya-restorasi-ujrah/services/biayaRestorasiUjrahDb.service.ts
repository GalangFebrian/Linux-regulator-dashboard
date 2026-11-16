import { getPool } from "@/lib/db";
import { ReportBiayaRestorasiUjrahData } from "@/lib/laporan-biaya-restorasi-ujrah/types/biayaRestorasiUjrah";

export async function getLaporanBiayaRestorasiUjrahFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportBiayaRestorasiUjrahData> {
  const pool = await getPool();

  const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].KETERANGAN
    ? qBank.rows[0].KETERANGAN
    : "PT BANK SYARIAH XYZ";

  let start = periodeStart;
  let end = periodeEnd;

  if (!start || !end) {
    const qDefault = await pool.query(`
      select max(b.tanggal_laporan) as maxdate 
      from tr_lgd_asset_inspection_trigger a
      left join source_lgd_collateral_recovery b on a.no_rekening = b.nomor_rekening and a.no_agunan = b.kode_registeragunan
    `);

    if (qDefault.rows.length > 0 && qDefault.rows[0].maxDate) {
      const dbMaxDate = new Date(qDefault.rows[0].maxDate);
      start = dbMaxDate.toISOString().split("T")[0];
      end = start;
    } else {
      start = "2026-07-31";
      end = "2026-07-31";
    }
  }

  const userQuery = `
    select status_kelayakanperbaikan, count(kode_registeragunan) as jml_aset
    ,sum(estimasi_material) estimasi_material
    ,sum(estimasi_ujrahjasa) estimasi_ujrahjasa
    ,sum(estimasi_material+estimasi_ujrahjasa) total_potongan
    from (
      select 
      kode_registeragunan
      ,nominal_biaya  as estimasi_ujrahjasa
      ,0 as estimasi_material -- konfirmasi
      ,case 
           when nilai_agunan <= 0 then 1.0000 
           else round((nominal_biaya) / nilai_agunan, 4) 
      end as repair_to_nrv_ratio
      ,case 
              when (case  when nilai_agunan <= 0 then 1.0000  else round((nominal_biaya) / nilai_agunan, 4)  end) <= 0.4000 then 'Layak Reparasi'
              else 'Tidak Layak'
          end as status_kelayakanperbaikan
      ,b.tanggal_laporan
      from tr_lgd_asset_inspection_trigger a
      left join source_lgd_collateral_recovery b on a.no_rekening = b.nomor_rekening and a.no_agunan = b.kode_registeragunan
      where b.tanggal_laporan between @periodeStart and @periodeEnd
    )z group by status_kelayakanperbaikan
  `;

  const qData = await pool.request()
    .input("periodeStart", '' /* sql.VarChar */, start)
    .input("periodeEnd", '' /* sql.VarChar */, end)
    .query(userQuery);

  const kelayakanData = qData.rows.map(row => ({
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
