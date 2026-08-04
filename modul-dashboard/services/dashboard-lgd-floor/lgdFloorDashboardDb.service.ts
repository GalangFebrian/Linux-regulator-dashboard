import { getPool } from "@/lib/db";
import type { ReportLgdFloorDashboardData, LgdFloorDashboardItem } from "@/modul-dashboard/types/dashboard-lgd-floor/lgdFloorDashboard";

export async function getLaporanLgdFloorDashboardFromDB(): Promise<ReportLgdFloorDashboardData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.request().query(`select top 1 KETERANGAN from Ref_NamaBank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT Bank Syariah";

  // 1. Fetch Snapshot Date
  const qDate = await pool.request().query(`select EOMONTH(DATEADD(m,-1,DateNow)) as DateNow from Ref_CurrentDate`);
  let snapshotDate = "";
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

  // 2. Fetch Segments List
  const qSegmen = await pool.request().query(`select name from segment where KodeForm='LGD'`);
  const segments = qSegmen.recordset.map((r: any) => r.name);

  // Use the exact SQL script provided by the user
  const query = `
    SELECT [CIF]
      ,[No_Fasilitas]
      ,[Segmen]
      ,[Akad]
      ,[EAD_Netto]
      ,[NRV]
      ,[LGD_Mentah]
      ,[LGD_Raw]
      ,[Floor_Limit]
      ,[LGD_Final]
      ,[Persen_LGD_Final]
      ,[Status_Validasi]
      ,[Tanggal_Laporan]
  FROM [ReportAudit_Implementasi_LGD_Floor]
  `;

  const q = await pool.request().query(query);

  const data: LgdFloorDashboardItem[] = q.recordset.map((row: any) => ({
    noCif: row.CIF || "",
    noFasilitas: row.No_Fasilitas || "",
    segmen: row.Segmen || "Unknown",
    ead: Number(row.EAD_Netto) || 0,
    nrv: Number(row.NRV) || 0,
    lgdMentah: Number(row.LGD_Mentah) || 0,
    lgdFinal: Number(row.LGD_Final) || 0,
    persenLgdFinal: Number(row.Persen_LGD_Final) || 0,
    status: (row.Status_Validasi || "").toUpperCase(),
  }));

  return {
    items: data,
    bankName,
    snapshotDate,
    segments,
  };
}
