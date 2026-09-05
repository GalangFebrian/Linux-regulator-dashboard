import { getPool } from "@/lib/db";
import { ReportHaircutAgunanData, HaircutAgunanItem } from "@/lib/laporan-parameter-haircut-agunan/types/haircutAgunan";

export async function getLaporanHaircutAgunanFromDB(
  segmen: string = "ALL",
  agunan: string = "ALL"
): Promise<ReportHaircutAgunanData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.request().query(`select top 1 KETERANGAN from Ref_NamaBank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT Bank Syariah XYZ";

  // 1. Fetch Lists for dropdowns
  const qSegmen = await pool.request().query(`select name from segment where KodeForm='LGD'`);
  const segmenList = qSegmen.recordset.map((r) => r.name);

  const qAgunan = await pool.request().query(`select Keterangan from Ref_Agunan`);
  const agunanList = qAgunan.recordset.map((r) => r.Keterangan);

  let query = `
    SELECT 
		Segmen_Pembiayaan
      ,Tipe_Agunan
      ,FSV_Discount
      ,Istishna_Penalty
      ,Liquidasi_Cost
      ,Time_To_Sale
      ,Status_Otorisasi
	FROM ReportAudit_Ringkasan_Parameter_Haircut_Agunan
  `;

  const conditions = [];
  let filterSegmen = segmen;
  if (segmen !== "ALL") {
    if (filterSegmen.includes("-")) {
      filterSegmen = filterSegmen.substring(filterSegmen.indexOf("-") + 1).trim();
    }
    conditions.push("Segmen_Pembiayaan = @segmenClean");
  }
  if (agunan !== "ALL") conditions.push("Tipe_Agunan = @agunan");

  if (conditions.length > 0) {
    query += " WHERE " + conditions.join(" AND ");
  }

  query += " ORDER BY Segmen_Pembiayaan ASC";

  const q = await pool.request()
    .input('segmenClean', filterSegmen)
    .input('agunan', agunan)
    .query(query);

  const data: HaircutAgunanItem[] = q.recordset.map((row) => ({
    segmen: row.Segmen_Pembiayaan || "",
    jenisAgunan: row.Tipe_Agunan || "",
    fsvDisc: Number(row.FSV_Discount) || 0,
    penalty: Number(row.Istishna_Penalty) || 0,
    liqCost: Number(row.Liquidasi_Cost) || 0,
    timeToSale: row.Time_To_Sale || "0 Bulan",
    statusOtorisasi: row.Status_Otorisasi || "",
  }));

  return {
    meta: {
      bankName: bankName,
      reportTitle: "REPORT AUDIT : RINGKASAN PARAMETER HAIRCUT AGUNAN",
      segmenList,
      agunanList,
    },
    data,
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
