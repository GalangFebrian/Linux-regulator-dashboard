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
  const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].KETERANGAN
    ? qBank.rows[0].KETERANGAN
    : "PT Bank Syariah XYZ";

  // 1. Fetch Lists for dropdowns
  const qAkad = await pool.query(`select keterangan from ref_jenisakad`);
  const akadList = qAkad.rows.map((r: any) => r.KETERANGAN);

  // 2. Format Period string for meta
  let snapshotDate = `${periodeStart} s/d ${periodeEnd}`;

  let query = `
    select 
cif
      ,no_fasilitas
      ,akad
      ,stage
      ,ead_netto
      ,nrv
      ,lgd_raw
      ,floor_limit
      ,persen_lgd_final
      ,status_validasi
      ,tanggal_laporan
  from reportaudit_implementasi_lgd_floor
  where tanggal_laporan between @periodeStart and @periodeEnd
  `;

  if (akad !== "ALL") {
    query += ` and Akad = @akad `;
  }
  if (searchQuery) {
    query += ` and (CIF LIKE '%' + @searchQuery + '%' OR No_Fasilitas LIKE '%' + @searchQuery + '%') `;
  }
  if (statusValidasi !== "ALL") {
    query += ` and Status_Validasi = @statusValidasi `;
  }

  // Adding ORDER BY just to be consistent
  query += ` ORDER BY Akad ASC `;

  const q = await pool.request()
    .input('periodeStart', periodeStart)
    .input('periodeEnd', periodeEnd)
    .input('akad', akad)
    .input('searchQuery', searchQuery)
    .input('statusValidasi', statusValidasi)
    .query(query);

  const data: LgdFloorValidationItem[] = q.rows.map((row: any) => ({
    noCif: row.CIF || "",
    noFasilitas: row.No_Fasilitas || "",
    akad: row.Akad || "",
    stage: row.Stage || "",
    segmen: row.Akad || "",
    eadNetto: Number(row.EAD_Netto) || 0,
    nrv: Number(row.NRV) || 0,
    lgdMentah: Number(row.NRV) || 0,
    lgdRaw: Number(row.LGD_Raw) || 0,
    floorLimit: Number(row.Floor_Limit) || 0,
    lgdFinal: Number(row.Persen_LGD_Final) || 0,
    persenLgdFinal: Number(row.Persen_LGD_Final) || 0,
    statusValidasi: row.Status_Validasi || "",
  }));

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
