import { getPool } from "@/lib/db";
import { ReportUnsecuredFloorLgdData, ReportUnsecuredFloorLgdItem } from "@/lib/kpi-unsecured-floor-limit-LGD/types/unsecuredFloorLimitLgd";

export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `select * from ref_dashboard_theme where is_active = true`;
    const result = await pool.query(query);
    if (result.rows && result.rows.length > 0) {
      return result.rows[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}

export async function getUnsecuredFloorLimitLgdFromDB(
  searchQuery?: string,
  tanggalFilter?: string
): Promise<ReportUnsecuredFloorLgdData> {
  let bankName = "PT MADANI INTELSYSDATA";
  let tanggalPosisiData = tanggalFilter || "2025-12-31";

  let data: ReportUnsecuredFloorLgdItem[] = [];

  try {
    const pool = await getPool();
    // Fetch Bank Name
    try {
      const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
        bankName = qBank.rows[0].keterangan;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Tanggal Data (only if not provided in URL)
    if (!tanggalFilter) {
      try {
        const qDate = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`);
        if (qDate.rows.length > 0 && qDate.rows[0].datenow) {
          tanggalPosisiData = qDate.rows[0].datenow;
        }
      } catch (e) {
        console.warn("Failed to fetch DateNow", e);
      }
    }

    const params: any[] = [tanggalPosisiData];

    let queryStr = `
      select
      coalesce(c.name, a.segmen) as segmen,
      a.start_default_balance as total_ead_macet,
      case when coalesce(a.lgd_collateral_recovery, 0) = 0 then a.start_default_balance else 0 end as unsecured_ead,
      a.lgdori as raw_lgd,
      b.base_lgd_unsecured as unsecured_floor,
      a.lgd as final_unsecured_lgd,
      case when a.lgdori <= b.base_lgd_unsecured then 'FLOOR APPLIED' else 'ACTUAL LOSS' end as status
      from lgd_calculation a
      left join (select segmen, avg(base_lgd_unsecured) as base_lgd_unsecured from lgd_calculation_detail group by segmen) b on a.segmen::text = b.segmen::text
      left join (select id, ltrim(substring(name, strpos(name, '-') + 1, length(name))) as name from segment where kodeform = 'LGD') c on a.segmen::text = c.id::text
      where to_char(a.tanggal_laporan, 'YYYY-MM-DD') = $1
    `;

    if (searchQuery && searchQuery.trim() !== "") {
      params.push(`%${searchQuery.trim()}%`);
      queryStr += ` and coalesce(c.name, a.segmen) ilike $2`;
    }

    const qData = await pool.query(queryStr, params);
    if (qData.rows && qData.rows.length > 0) {
      data = qData.rows.map((row: any) => ({
        segmen: row.segmen || "",
        totalEadMacet: Number(row.total_ead_macet ?? 0),
        unsecuredEad: Number(row.unsecured_ead ?? 0),
        rawLgd: Number(row.raw_lgd ?? 0),
        unsecuredFloor: Number(row.unsecured_floor ?? 0),
        finalUnsecuredLgd: Number(row.final_unsecured_lgd ?? 0),
        status: row.status ?? "",
      }));
    }

  } catch (e) {
    console.warn("Failed to fetch real data", e);
  }

  const dateObj = new Date(tanggalPosisiData);
  const formattedPeriode = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateObj);

  return {
    meta: {
      bankName,
      tanggalProses: tanggalPosisiData,
      tanggalPosisiData: tanggalPosisiData,
      tanggalCetak: new Date().toLocaleDateString("id-ID"),
      periodeEkstraksi: formattedPeriode,
      scope: "Mutlak Stage 2 (Default)",
    },
    data,
  };
}
