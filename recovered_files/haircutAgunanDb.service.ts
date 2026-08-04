import { getPool } from "@/lib/db";
import { ReportHaircutAgunanData, HaircutAgunanItem } from "@/app/types/haircutAgunan";
import { getDefaultPeriode } from "@/app/services/jurnalCkpnSyariahDb.service";

export async function getLaporanHaircutAgunanFromDB(
  periode: string,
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

  if (segmen !== "ALL") {
    query += ` and Segmen_Pembiayaan = @segmen `;
  }
  if (agunan !== "ALL") {
    query += ` and Tipe_Agunan = @agunan `;
  }

  const q = await pool.request()
    .input('Segmen_Pembiayaan', segmen)
    .input('Tipe_Agunan', agunan)
    .query(query);

  const data: HaircutAgunanItem[] = q.recordset.map((row) => ({
    segmen: row.Segmen_Pembiayaan || "",
    jenisAgunan: row.Tipe_Agunan || "",
    fsvDisc: Number(row.FSV_Discount) || 0,
    penalty: Number(row.Istishna_Penalty) || 0,
    liqCost: Number(row.Liquidasi_Cost) || 0,
    timeToSale: row.Time_To_Sale || "0 bulan",
    statusOtorisasi: row.Status_Otorisasi || "",
  }));

  return {
    meta: {
      bankName: bankName,
      reportTitle: "REPORT AUDIT : RINGKASAN PARAMETER HAIRCUT AGUNAN",
      snapshotDate: periode,
      segmenList,
      agunanList,
    },
    data,
  };
}
