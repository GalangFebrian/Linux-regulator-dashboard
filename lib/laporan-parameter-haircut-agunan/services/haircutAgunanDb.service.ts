import { getPool } from "@/lib/db";
import { ReportHaircutAgunanData, HaircutAgunanItem } from "@/lib/laporan-parameter-haircut-agunan/types/haircutAgunan";

export async function getLaporanHaircutAgunanFromDB(
  segmen: string = "ALL",
  agunan: string = "ALL"
): Promise<ReportHaircutAgunanData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].KETERANGAN
    ? qBank.rows[0].KETERANGAN
    : "PT Bank Syariah XYZ";

  // 1. Fetch Lists for dropdowns
  const qSegmen = await pool.query(`select name from segment where kodeform='LGD'`);
  const segmenList = qSegmen.rows.map((r) => r.name);

  const qAgunan = await pool.query(`select keterangan from ref_agunan`);
  const agunanList = qAgunan.rows.map((r) => r.Keterangan);

  let query = `
    select 
		segmen_pembiayaan
      ,tipe_agunan
      ,fsv_discount
      ,istishna_penalty
      ,liquidasi_cost
      ,time_to_sale
      ,status_otorisasi
	from reportaudit_ringkasan_parameter_haircut_agunan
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
    query += " where " + conditions.join(" AND ");
  }

  query += " ORDER BY Segmen_Pembiayaan ASC";

  const q = await pool.request()
    .input('segmenClean', filterSegmen)
    .input('agunan', agunan)
    .query(query);

  const data: HaircutAgunanItem[] = q.rows.map((row) => ({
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
