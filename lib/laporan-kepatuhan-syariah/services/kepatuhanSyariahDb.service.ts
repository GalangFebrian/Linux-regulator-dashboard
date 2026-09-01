import { getPool } from "@/lib/db";
import { ReportKepatuhanSyariahData } from "@/lib/laporan-kepatuhan-syariah/types/kepatuhanSyariah";
import sql from "mssql";

export async function getLaporanKepatuhanSyariahFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportKepatuhanSyariahData> {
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
      WHERE isnull(a.status_halal,'') != ''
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
    select 
    a.status_halal as Status_Kepatuhan
    ,a.kategori_pelanggaran as kategori_pelanggaran
    ,Count(b.Kode_RegisterAgunan) as Jumlah_Aset
    ,SUM(Nilai_Agunan) as Input_NRV
    ,SUM(isnull(Nominal_Haircut,0)+isnull(Nominal_Biaya,0)+isnull(Nominal_Vintage,0)) as Penalty_Syariah
    ,SUM(isnull(case when EffectiveCollateralValue < 0 then 0 else EffectiveCollateralValue end,0)) as Cleansed_NRV
    ,b.Tanggal_Laporan
    from tr_lgd_asset_inspection_trigger A
    left join Source_LGD_Collateral_Recovery B on a.no_rekening = b.Nomor_rekening and a.no_agunan = b.Kode_RegisterAgunan
    where isnull(a.status_halal,'') != '' and b.Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd
    group by a.status_halal,a.kategori_pelanggaran,b.Tanggal_Laporan
  `;

  const qData = await pool.request()
    .input("periodeStart", sql.VarChar, start)
    .input("periodeEnd", sql.VarChar, end)
    .query(userQuery);

  const data = qData.recordset.map(row => ({
    statusKepatuhan: row.Status_Kepatuhan || "-",
    kategoriPelanggaran: row.kategori_pelanggaran || "-",
    jumlahAset: row.Jumlah_Aset || 0,
    inputNrv: row.Input_NRV || 0,
    penaltiSyariah: row.Penalty_Syariah || 0,
    cleansedNrv: row.Cleansed_NRV || 0,
    tanggalLaporan: row.Tanggal_Laporan ? new Date(row.Tanggal_Laporan).toISOString().split('T')[0] : "-",
  }));

  const tglData = data.length > 0 && data[0].tanggalLaporan !== "-"
    ? data[0].tanggalLaporan
    : start;

  return {
    meta: {
      bankName: bankName,
      tanggalPosisiData: tglData,
      tanggalCetak: new Date().toISOString().split("T")[0],
      distribusi: "Direktur Manajemen Risiko, Dewan Pengawas Syariah (DPS)",
      wormSignature: "5d6e7f8a9b0c-DPS-ALERT-HALAL-CHECK-20260731",
      startDate: start,
      endDate: end,
    },
    data: data,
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
