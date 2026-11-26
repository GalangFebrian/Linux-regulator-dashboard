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
        const qDate = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`);
        if (qDate.rows.length > 0 && (qDate.rows[0].DateNow || qDate.rows[0].datenow)) {
          tanggalPosisiData = qDate.rows[0].DateNow || qDate.rows[0].datenow;
        }
      } catch (e) {
        tanggalPosisiData = "2025-12-31";
      }
    }

    const request = pool.request();
    if (tanggalPosisiData) {
      request.input('tanggalPosisiData', tanggalPosisiData);
    }

    let queryStr = `
      select
      coalesce(c.name, a.segmen) as segmen,
      a.start_default_balance as total_ead_macet,
      case when coalesce(a.lgd_collateral_recovery, 0) = 0 then a.start_default_balance else 0 end as unsecured_ead,
      a."LGDOri" as raw_lgd,
      b.base_lgd_unsecured as unsecured_floor,
      a."LGD" as final_unsecured_lgd,
      case when a."LGDOri" <= b.base_lgd_unsecured then 'FLOOR APPLIED' else 'ACTUAL LOSS' end as status
      from "LGD_Calculation" a
      left join (select segmen, avg(base_lgd_unsecured) as base_lgd_unsecured from "LGD_Calculation_Detail" group by segmen) b on a.segmen::text = b.segmen::text
      left join (select id, ltrim(substring(name, strpos(name, '-') + 1, length(name))) as name from segment where kodeform='LGD') c on a.segmen::text = c.id::text
      where to_char(a."Tanggal_Laporan", 'YYYY-MM-DD') = @tanggalPosisiData
    `;

    const qData = await request.query(queryStr);
    if (qData.rows && qData.rows.length > 0) {
      data = qData.rows.map((row: any) => ({
        segmen: row.segmen || "",
        totalEadMacet: Number(row.Total_EAD_Macet ?? row.total_ead_macet ?? 0),
        unsecuredEad: Number(row.Unsecured_EAD ?? row.unsecured_ead ?? 0),
        rawLgd: Number(row.Raw_LGD ?? row.raw_lgd ?? 0),
        unsecuredFloor: Number(row.Unsecured_Floor ?? row.unsecured_floor ?? 0),
        finalUnsecuredLgd: Number(row.Final_Unsecured_LGD ?? row.final_unsecured_lgd ?? 0),
        status: row.Status ?? row.status ?? "",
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
