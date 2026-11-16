import { getPool } from "@/lib/db";
import type { ReportLgdFloorDashboardData, LgdFloorDashboardItem } from "@/lib/dashboard-lgd-floor/types/lgdFloorDashboard";

export async function getLaporanLgdFloorDashboardFromDB(): Promise<ReportLgdFloorDashboardData> {
  const pool = await getPool();

  let theme = null;
  try {
    const qTheme = await pool.query(`
      select 
        id, theme_name, is_active, color_bg_header, color_text_primary, 
        color_text_muted, color_bg_box, color_border, color_accent, updated_at
      from ref_dashboard_theme 
      where is_active = true
    `);
    if (qTheme.rows.length > 0) {
      theme = qTheme.rows[0];
    }
  } catch (e) {
    console.error("Failed to fetch theme:", e);
  }

  // 0. Fetch Bank Name
  const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].KETERANGAN
    ? qBank.rows[0].KETERANGAN
    : "PT Bank Syariah";

  // 1. Fetch Snapshot Date
  const qDate = await pool.query(`select (date_trunc('month', datenow))::date - 1 as datenow from ref_currentdate`);
  let snapshotDate = "";
  if (qDate.rows.length > 0 && qDate.rows[0].DateNow) {
    const d = qDate.rows[0].DateNow;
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
  const qSegmen = await pool.query(`select ltrim(substring(name, strpos(name, '-') + 1, length(name))) from segment where kodeform='LGD' and id!='99'`);
  const segments = qSegmen.rows.map((r: any) => r.name);

  // Use the exact SQL script provided by the user
  const query = `
    select cif
      ,no_fasilitas
      ,segmen
      ,akad
      ,ead_netto
      ,nrv
      ,lgd_mentah
      ,lgd_raw
      ,floor_limit
      ,lgd_final
      ,persen_lgd_final
      ,status_validasi
      ,tanggal_laporan
  from reportaudit_implementasi_lgd_floor
  `;

  const q = await pool.query(query);

  const data: LgdFloorDashboardItem[] = q.rows.map((row: any) => ({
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
