import { getPool } from "@/lib/db";
import { ReportUnsecuredFloorLgdData, ReportUnsecuredFloorLgdItem } from "@/lib/kpi-unsecured-floor-limit-LGD/types/unsecuredFloorLimitLgd";

export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `SELECT * FROM Ref_Dashboard_Theme where is_active='1'`;
    const result = await pool.request().query(query);
    if (result.recordset && result.recordset.length > 0) {
      return result.recordset[0];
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
  let tanggalPosisiData = tanggalFilter || "2026-08-31";

  let data: ReportUnsecuredFloorLgdItem[] = [];

  try {
    const pool = await getPool();
    // Fetch Bank Name
    try {
      const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
      if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
        bankName = qBank.recordset[0].KETERANGAN;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Tanggal Data (only if not provided in URL)
    if (!tanggalFilter) {
      try {
        const qDate = await pool.request().query(`select FORMAT(EOMONTH(DATEADD(m,-1,DateNow)), 'yyyy-MM-dd') as DateNow from Ref_CurrentDate`);
        if (qDate.recordset.length > 0 && qDate.recordset[0].DateNow) {
          tanggalPosisiData = qDate.recordset[0].DateNow;
        }
      } catch (e) {
        console.warn("Failed to fetch DateNow", e);
      }
    }

    const request = pool.request();
    request.input('tanggalPosisiData', tanggalPosisiData);

    let queryStr = `
      select
      c.name as segmen,
      start_default_balance as Total_EAD_Macet,
      CASE WHEN lgd_collateral_recovery = '0' THEN start_default_balance ELSE '0' END AS Unsecured_EAD,
      LGDOri as Raw_LGD,
      b.base_lgd_unsecured as Unsecured_Floor,
      LGD as Final_Unsecured_LGD,
      CASE WHEN LGDOri <= b.base_lgd_unsecured THEN 'FLOOR APPLIED' ELSE 'ACTUAL LOSS' END AS Status
      from LGD_Calculation a
      left join (select segmen,AVG(base_lgd_unsecured) as base_lgd_unsecured from LGD_Calculation_Detail group by segmen)b on a.segmen = b.segmen
      left join (select id,LTRIM(SUBSTRING([name], CHARINDEX('-', [name]) + 1, LEN([name]))) as Name from segment where KodeForm='LGD') c on a.segmen = c.id
      where a.Tanggal_Laporan = @tanggalPosisiData
    `;

    const qData = await request.query(queryStr);
    if (qData.recordset && qData.recordset.length > 0) {
      data = qData.recordset.map((row: any) => ({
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
