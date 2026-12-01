import { getPool } from "@/lib/db";
import type { ReportLgdFloorValidationData, LgdFloorValidationItem } from "@/lib/laporan-lgd-floor-validation/types/lgdFloorValidation";

export async function getLaporanLgdFloorValidationFromDB(
  periodeStart: string,
  periodeEnd: string,
  akad: string = "ALL",
  searchQuery: string = "",
  statusValidasi: string = "ALL"
): Promise<ReportLgdFloorValidationData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT Bank Syariah XYZ";

  // 1. Fetch Lists for dropdowns
  const qAkad = await pool.query(`select keterangan from ref_jenisakad where keterangan is not null order by sandi asc`);
  const akadList = qAkad.rows.map((r: any) => r.keterangan);

  // 2. Format Period string for meta
  let snapshotDate = `${periodeStart} s/d ${periodeEnd}`;

  const params: any[] = [periodeStart, periodeEnd];
  let query = `
    select
      a.cifno as cif,
      a.nomorrekening as no_fasilitas,
      ltrim(substring(b.name, strpos(b.name, '-') + 1, length(b.name))) as segmen,
      c.keterangan as akad,
      '2' as stage,
      a.startdefaultbalance as ead_netto,
      a.totalrecovery as nrv,
      coalesce(a.startdefaultbalance, 0) - coalesce(a.totalrecovery, 0) as lgd_mentah,
      a.lgdrate as lgd_raw,
      a.base_lgd_unsecured as floor_limit,
      a.lgdfinalrate as persen_lgd_final,
      case when a.lgdrate < a.base_lgd_unsecured then 'FLOORED' else 'PASS' end as status_validasi,
      to_char(a.tanggallaporan, 'YYYY-MM-DD') as tanggal_laporan
    from lgd_calculation_detail a
    left join segment b on a.segmen::text = b.id::text and b.kodeform = 'LGD'
    left join ref_jenisakad c on a.jenisakad = c.sandi
    where to_char(a.tanggallaporan, 'YYYY-MM-DD') between $1 and $2
  `;

  if (akad !== "ALL") {
    params.push(akad);
    query += ` and c.keterangan = $${params.length} `;
  }
  if (searchQuery) {
    params.push(`%${searchQuery}%`);
    query += ` and (a.cifno ilike $${params.length} or a.nomorrekening ilike $${params.length}) `;
  }
  if (statusValidasi !== "ALL") {
    params.push(statusValidasi.toUpperCase());
    query += ` and (case when a.lgdrate < a.base_lgd_unsecured then 'FLOORED' else 'PASS' end) = $${params.length} `;
  }

  query += ` order by c.keterangan asc, a.nomorrekening asc `;

  let data: LgdFloorValidationItem[] = [];
  try {
    const q = await pool.query(query, params);

    data = q.rows.map((row: any) => ({
      noCif: row.cif || "",
      noFasilitas: row.no_fasilitas || "",
      akad: row.akad || "",
      stage: row.stage || "2",
      segmen: row.segmen || "",
      eadNetto: Number(row.ead_netto) || 0,
      nrv: Number(row.nrv) || 0,
      lgdMentah: Number(row.lgd_mentah) || 0,
      lgdRaw: Number(row.lgd_raw) || 0,
      floorLimit: Number(row.floor_limit) || 0,
      lgdFinal: Number(row.persen_lgd_final) || 0,
      persenLgdFinal: Number(row.persen_lgd_final) || 0,
      statusValidasi: String(row.status_validasi || "").toUpperCase(),
    }));
  } catch (e) {
    console.error("Failed to fetch laporan-lgd-floor-validation data:", e);
  }

  return {
    meta: {
      reportTitle: "REPORT AUDIT: IMPLEMENTASI LGD FLOOR 0% (ANTI-NEGATIVE LGD)",
      snapshotDate,
      startDate: periodeStart,
      endDate: periodeEnd,
      akadList,
      bankName,
      akad,
      searchQuery,
      statusValidasi,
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
