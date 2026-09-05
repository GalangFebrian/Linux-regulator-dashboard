import { getPool } from "@/lib/db";
import type { ReportLgdFloorDashboardData, LgdFloorDashboardItem } from "@/lib/dashboard-lgd-floor/types/lgdFloorDashboard";

export async function getLaporanLgdFloorDashboardFromDB(): Promise<ReportLgdFloorDashboardData> {
  const pool = await getPool();

  let theme = null;
  try {
    const qTheme = await pool.request().query(`
      select 
        id, theme_name, is_active, color_bg_header, color_text_primary, 
        color_text_muted, color_bg_box, color_border, color_accent, updated_at
      From Ref_Dashboard_Theme 
      where is_active = 1
    `);
    if (qTheme.recordset.length > 0) {
      theme = qTheme.recordset[0];
    }
  } catch (e) {
    console.error("Failed to fetch theme:", e);
  }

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
  const qSegmen = await pool.request().query(`select LTRIM(SUBSTRING([name], CHARINDEX('-', [name]) + 1, LEN([name]))) from segment where KodeForm='LGD' and id!='99'`);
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
    lgdFinal: Number(row.LGD_Raw) || 0,
    persenLgdFinal: Number(row.Persen_LGD_Final) || 0,
    status: (row.Status_Validasi || "").toUpperCase(),
  }));

  return {
    items: data,
    bankName,
    snapshotDate,
    segments,
    theme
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
