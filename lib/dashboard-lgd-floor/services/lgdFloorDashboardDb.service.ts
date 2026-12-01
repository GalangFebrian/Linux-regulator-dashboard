import { getPool } from "@/lib/db";
import type {
  ReportLgdFloorDashboardData,
  LgdFloorDashboardItem,
  LgdFloorDashboardFilters,
  LgdFloorAkadOption,
} from "@/lib/dashboard-lgd-floor/types/lgdFloorDashboard";

export async function getLaporanLgdFloorDashboardFromDB(
  filters?: LgdFloorDashboardFilters
): Promise<ReportLgdFloorDashboardData> {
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
  let bankName = "PT Bank Syariah";
  try {
    const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
      bankName = String(qBank.rows[0].keterangan);
    }
  } catch (e) {
    console.error("Failed to fetch bank name:", e);
  }

  // 1. Fetch Snapshot Date
  let snapshotDate = "2025-12-31";
  try {
    const qDate = await pool.query(
      `select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`
    );
    if (qDate.rows.length > 0 && qDate.rows[0].datenow) {
      snapshotDate = String(qDate.rows[0].datenow).split("T")[0];
    }
  } catch (e) {
    console.error("Failed to fetch snapshot date:", e);
  }

  // 2. Fetch Segments List
  let segments: string[] = [];
  try {
    const qSegmen = await pool.query(
      `select ltrim(substring(name, strpos(name, '-') + 1, length(name))) as name from segment where kodeform = 'LGD' and id != 99 order by id asc`
    );
    segments = qSegmen.rows.map((r: any) => String(r.name || "").trim()).filter(Boolean);
  } catch (e) {
    console.error("Failed to fetch segments:", e);
  }

  // 3. Fetch Jenis Akad List
  let akadList: LgdFloorAkadOption[] = [];
  try {
    const qAkad = await pool.query(
      `select sandi, keterangan from ref_jenisakad where keterangan is not null order by sandi asc`
    );
    akadList = qAkad.rows.map((r: any) => ({
      sandi: String(r.sandi || "").trim(),
      keterangan: String(r.keterangan || "").trim(),
    }));
  } catch (e) {
    console.error("Failed to fetch akad list:", e);
  }

  const activeTanggal = filters?.tanggal || snapshotDate || "2025-12-31";
  const activeSegmen = filters?.segmen || "ALL";
  const activeAkad = filters?.akad || "ALL";
  const activeStatus = filters?.status || "ALL";
  const activeSearch = (filters?.search || "").trim();

  let data: LgdFloorDashboardItem[] = [];
  try {
    const params: any[] = [activeTanggal];
    let query = `
      select
        a.cifno as no_cif,
        a.nomorrekening as no_fasilitas,
        ltrim(substring(b.name, strpos(b.name, '-') + 1, length(b.name))) as segmen,
        c.keterangan as jenis_akad,
        '2' as stage,
        a.startdefaultbalance as ead,
        a.totalrecovery as nrv,
        coalesce(a.startdefaultbalance, 0) - coalesce(a.totalrecovery, 0) as lgd_mentah_rupiah,
        a.lgdrate as lgd_mentah_persen,
        a.base_lgd_unsecured as floor_limit,
        a.lgdfinalrate as lgdfinalrate,
        to_char(a.tanggallaporan, 'YYYY-MM-DD') as tanggallaporan,
        case when a.lgdrate < a.base_lgd_unsecured then 'FLOORED' else 'PASS' end as status
      from lgd_calculation_detail a
      left join segment b on a.segmen::text = b.id::text and b.kodeform = 'LGD'
      left join ref_jenisakad c on a.jenisakad = c.sandi
      where to_char(a.tanggallaporan, 'YYYY-MM-DD') = $1
    `;

    if (activeSegmen !== "ALL") {
      params.push(activeSegmen);
      query += ` and ltrim(substring(b.name, strpos(b.name, '-') + 1, length(b.name))) = $${params.length}`;
    }

    if (activeAkad !== "ALL") {
      params.push(activeAkad);
      query += ` and a.jenisakad = $${params.length}`;
    }

    if (activeStatus !== "ALL") {
      params.push(activeStatus.toUpperCase());
      query += ` and (case when a.lgdrate < a.base_lgd_unsecured then 'FLOORED' else 'PASS' end) = $${params.length}`;
    }

    if (activeSearch !== "") {
      params.push(`%${activeSearch}%`);
      query += ` and (a.cifno ilike $${params.length} or a.nomorrekening ilike $${params.length})`;
    }

    query += ` order by a.nomorrekening asc`;

    const q = await pool.query(query, params);

    data = q.rows.map((row: any) => ({
      noCif: row.no_cif || "",
      noFasilitas: row.no_fasilitas || "",
      segmen: row.segmen || "Unknown",
      akad: row.jenis_akad || "",
      stage: row.stage || "2",
      ead: Number(row.ead) || 0,
      nrv: Number(row.nrv) || 0,
      lgdMentah: Number(row.lgd_mentah_rupiah) || 0,
      lgdFinal: Number(row.lgd_mentah_persen) || 0,
      floorLimit: Number(row.floor_limit) || 0,
      persenLgdFinal: Number(row.lgdfinalrate) || 0,
      tanggalLaporan: row.tanggallaporan || "",
      status: String(row.status || "").toUpperCase(),
    }));
  } catch (e) {
    console.error("Failed to fetch dashboard-lgd-floor data:", e);
  }

  return {
    items: data,
    bankName,
    snapshotDate: activeTanggal,
    segments,
    akadList,
    filters: {
      tanggal: activeTanggal,
      segmen: activeSegmen,
      akad: activeAkad,
      status: activeStatus,
      search: activeSearch,
    },
    theme,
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
