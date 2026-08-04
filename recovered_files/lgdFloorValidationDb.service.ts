import { getPool } from "@/lib/db";
import type { ReportLgdFloorValidationData, LgdFloorValidationItem } from "../types/lgdFloorValidation";

export async function getLaporanLgdFloorValidationFromDB(
  periode: string,
  akad: string = "ALL",
  statusValidasi: string = "ALL"
): Promise<ReportLgdFloorValidationData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.request().query(`select top 1 KETERANGAN from Ref_NamaBank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT Bank Syariah";

  // 1. Fetch Lists for dropdowns
  const qAkad = await pool.request().query(`select KETERANGAN from Ref_JenisAkad`);
  const akadList = qAkad.recordset.map((r: any) => r.KETERANGAN);

  // 2. Fetch Snapshot Date
  const qDate = await pool.request().query(`select EOMONTH(DATEADD(m,-1,DateNow)) as DateNow from Ref_CurrentDate`);
  let snapshotDate = periode;
  if (qDate.recordset.length > 0 && qDate.recordset[0].DateNow) {
    const d = qDate.recordset[0].DateNow;
    if (d instanceof Date) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      snapshotDate = `${year}-${month}-${day}`;
    } else {
      snapshotDate = String(d).split('T')[0];
    }
  }

  let query = `
    SELECT 
[CIF]
      ,[No_Fasilitas]
      ,[Akad]
      ,[EAD_Netto]
      ,[NRV]
      ,[LGD_Raw]
      ,[Floor_Limit]
      ,[LGD_Final]
      ,[Status_Validasi]
      ,[Tanggal_Laporan]
  FROM [ReportAudit_Implementasi_LGD_Floor]
  WHERE Tanggal_Laporan = @periode
  `;

  if (akad !== "ALL") {
    query += ` and Akad = @akad `;
  }

  if (statusValidasi !== "ALL") {
    if (statusValidasi === "FLOORED") {
      query += ` and LGD_Raw < Floor_Limit `;
    } else if (statusValidasi === "PASS") {
      query += ` and LGD_Raw >= Floor_Limit `;
    }
  }

  // Adding ORDER BY just to be consistent
  query += ` ORDER BY LGD_Raw ASC `;

  const q = await pool.request()
    .input('periode', periode)
    .input('akad', akad)
    .query(query);

  const data: LgdFloorValidationItem[] = q.recordset.map((row: any) => ({
    cif: row.CIF || "",
    noFasilitas: row.No_Fasilitas || "",
    akad: row.Akad || "",
    eadNetto: Number(row.EAD_Netto) || 0,
    nrv: Number(row.NRV) || 0,
    lgdRaw: Number(row.LGD_Raw) || 0,
    floorLimit: Number(row.Floor_Limit) || 0,
    lgdFinal: Number(row.LGD_Final) || 0,
    statusValidasi: row.Status_Validasi || "",
  }));

  return {
    meta: {
      reportTitle: "REPORT AUDIT: IMPLEMENTASI LGD FLOOR 0% (ANTI-NEGATIVE LGD)",
      snapshotDate,
      akadList,
      bankName,
    },
    data,
  };
}
