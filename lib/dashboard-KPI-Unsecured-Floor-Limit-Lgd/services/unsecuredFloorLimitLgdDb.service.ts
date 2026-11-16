import { getPool } from "@/lib/db";
import { DashboardUnsecuredFloorLgdData, ReportUnsecuredFloorLgdItem } from "@/lib/dashboard-KPI-Unsecured-Floor-Limit-Lgd/types/unsecuredFloorLimitLgd";

export async function getDashboardUnsecuredFloorLimitLgdFromDB(
  tanggalFilter?: string
): Promise<DashboardUnsecuredFloorLgdData> {
  let bankName = "PT MADANI INTELSYSDATA";
  let theme: any = null;
  let tanggalPosisiData = tanggalFilter;

  let data: ReportUnsecuredFloorLgdItem[] = [];

  try {
    const pool = await getPool();

    // Fetch Theme
    try {
      const qTheme = await pool.query(`select * from ref_dashboard_theme where is_active = true`);
      if (qTheme.rows.length > 0) {
        theme = qTheme.rows[0];
      }
    } catch (e) {
      console.warn("Failed to fetch theme", e);
    }

    // Fetch Bank Name
    try {
      const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
        bankName = qBank.rows[0].KETERANGAN;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    if (!tanggalPosisiData) {
      try {
        const qDate = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate`);
        if (qDate.rows.length > 0 && qDate.rows[0].DateNow) {
          tanggalPosisiData = qDate.rows[0].DateNow;
        }
      } catch (e) {
        tanggalPosisiData = "2026-08-31";
      }
    }

    const request = pool.request();
    if (tanggalPosisiData) {
      request.input('tanggalPosisiData', tanggalPosisiData);
    }

    let queryStr = `
      select
      c.name as segmen,
      start_default_balance as total_ead_macet,
      case when lgd_collateral_recovery = '0' then start_default_balance else '0' end as unsecured_ead,
      lgdori as raw_lgd,
      b.base_lgd_unsecured as unsecured_floor,
      lgd as final_unsecured_lgd,
      case when lgdori <= b.base_lgd_unsecured then 'FLOOR APPLIED' else 'ACTUAL LOSS' end as status
      from lgd_calculation a
      left join (select segmen,avg(base_lgd_unsecured) as base_lgd_unsecured from lgd_calculation_detail group by segmen)b on a.segmen = b.segmen
      left join (select id,ltrim(substring(name, strpos(name, '-') + 1, length(name))) as name from segment where kodeform='LGD') c on a.segmen = c.id
      where a.tanggal_laporan = @tanggalPosisiData
    `;

    const qData = await request.query(queryStr);
    if (qData.rows && qData.rows.length > 0) {
      data = qData.rows.map((row: any) => ({
        segmen: row.segmen || "",
        totalEadMacet: Number(row.Total_EAD_Macet || 0),
        unsecuredEad: Number(row.Unsecured_EAD || 0),
        rawLgd: Number(row.Raw_LGD || 0),
        unsecuredFloor: Number(row.Unsecured_Floor || 0),
        finalUnsecuredLgd: Number(row.Final_Unsecured_LGD || 0),
        status: row.Status || "",
      }));
    }

  } catch (e) {
    console.warn("Failed to fetch real data", e);
  }

  return {
    meta: {
      bankName,
      tanggalProses: "",
      tanggalPosisiData: tanggalPosisiData || "",
      tanggalCetak: new Date().toLocaleDateString("id-ID"),
      periodeEkstraksi: "",
      scope: "Mutlak Stage 2 (Default)",
    },
    data,
    theme
  };
}
