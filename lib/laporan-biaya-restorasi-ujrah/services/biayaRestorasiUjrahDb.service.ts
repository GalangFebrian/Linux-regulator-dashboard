import { getPool } from "@/lib/db";
import { ReportBiayaRestorasiUjrahData } from "@/lib/laporan-biaya-restorasi-ujrah/types/biayaRestorasiUjrah";

export async function getLaporanBiayaRestorasiUjrahFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportBiayaRestorasiUjrahData> {
  const pool = await getPool();

  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT BANK SYARIAH XYZ";

  let start = periodeStart;
  let end = periodeEnd;

  if (!start || !end) {
    try {
      const qDefault = await pool.query(`
        select to_char(max(b.tanggal_laporan), 'YYYY-MM-DD') as maxdate 
        from tr_lgd_asset_inspection_trigger a
        left join source_lgd_collateral_recovery b on a.no_rekening = b.nomor_rekening and a.no_agunan = b.kode_registeragunan
      `);

      if (qDefault.rows.length > 0 && qDefault.rows[0].maxdate) {
        start = String(qDefault.rows[0].maxdate);
        end = start;
      } else {
        start = "2026-07-31";
        end = "2026-07-31";
      }
    } catch (e) {
      console.error("Failed to fetch default date for biaya restorasi ujrah:", e);
      start = "2026-07-31";
      end = "2026-07-31";
    }
  }

  const userQuery = `
    select status_kelayakanperbaikan, count(kode_registeragunan) as jml_aset
    ,sum(estimasi_material) as estimasi_material
    ,sum(estimasi_ujrahjasa) as estimasi_ujrahjasa
    ,sum(estimasi_material + estimasi_ujrahjasa) as total_potongan
    from (
      select 
      kode_registeragunan
      ,nominal_biaya as estimasi_ujrahjasa
      ,0 as estimasi_material -- konfirmasi
      ,case 
           when nilai_agunan <= 0 then 1.0000 
           else round((nominal_biaya / nullif(nilai_agunan, 0))::numeric, 4) 
      end as repair_to_nrv_ratio
      ,case 
              when (case when nilai_agunan <= 0 then 1.0000 else round((nominal_biaya / nullif(nilai_agunan, 0))::numeric, 4) end) <= 0.4000 then 'Layak Reparasi'
              else 'Tidak Layak'
          end as status_kelayakanperbaikan
      ,b.tanggal_laporan
      from tr_lgd_asset_inspection_trigger a
      left join source_lgd_collateral_recovery b on a.no_rekening = b.nomor_rekening and a.no_agunan = b.kode_registeragunan
      where to_char(b.tanggal_laporan, 'YYYY-MM-DD') between $1 and $2
    ) z group by status_kelayakanperbaikan
  `;

  let kelayakanData: any[] = [];
  try {
    const qData = await pool.query(userQuery, [start, end]);

    kelayakanData = qData.rows.map((row: any) => ({
      statusKelayakan: row.status_kelayakanperbaikan || "-",
      jmlAset: Number(row.jml_aset) || 0,
      estimasiMaterial: Number(row.estimasi_material) || 0,
      estimasiUjrah: Number(row.estimasi_ujrahjasa) || 0,
      totalPotonganNrv: Number(row.total_potongan) || 0,
      isScrap: (row.status_kelayakanperbaikan || "").toLowerCase().includes("tidak layak")
    }));
  } catch (e) {
    console.error("Failed to fetch biaya restorasi ujrah data:", e);
  }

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
