import { getPool } from "@/lib/db";
import type { ReportLgdFloorDashboardData, LgdFloorDashboardItem } from "../types/lgdFloorDashboard";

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

  // Use the exact SQL script provided by the user
  const query = `
    select case when LGD_Mentah < 0 then 'Floored' else 'Pass' end as [Status],* from (
    select 
    CIF as No_CIF
    ,Nomor_Rekening as No_Fasilitas
    ,b.[name] as Segmen
    ,Baki_Debet as EAD
    ,EffectiveCollateralValue as NRV
    ,Baki_Debet - EffectiveCollateralValue as LGD_Mentah
    ,CASE 
                WHEN ISNULL(a.Baki_Debet, 0) > 0 THEN 
                    CASE 
                        WHEN (a.Baki_Debet - a.EffectiveCollateralValue) < 0 THEN 0
                        ELSE (a.Baki_Debet - a.EffectiveCollateralValue)
                    END
    END as LGD_Final
    ,CASE 
                WHEN ISNULL(a.Baki_Debet, 0) > 0 THEN 
                    CASE 
                        WHEN (a.Baki_Debet - a.EffectiveCollateralValue) / a.Baki_Debet < g.base_lgd_unsecured THEN g.base_lgd_unsecured
                        WHEN (a.Baki_Debet - a.EffectiveCollateralValue) / a.Baki_Debet > 1.0 THEN 1.0
                        ELSE (a.Baki_Debet - a.EffectiveCollateralValue) / a.Baki_Debet
                    END
    END as Persen_LGD_Final
    from LGD_Collateral_Recovery A
    left join segment B on a.Segmen = b.id and b.KodeForm = 'LGD'
    left join ms_ecl_akad_parameter g on a.jenis_akad = g.akad_code
    )Z
  `;

  const q = await pool.request().query(query);

  const data: LgdFloorDashboardItem[] = q.recordset.map((row: any) => ({
    noCif: row.No_CIF || "",
    noFasilitas: row.No_Fasilitas || "",
    segmen: row.Segmen || "Unknown",
    ead: Number(row.EAD) || 0,
    nrv: Number(row.NRV) || 0,
    lgdMentah: Number(row.LGD_Mentah) || 0,
    lgdFinal: Number(row.LGD_Final) || 0,
    persenLgdFinal: Number(row.Persen_LGD_Final) || 0,
    status: (row.Status || "").toUpperCase(),
  }));

  return {
    meta: {
      reportTitle: "DASHBOARD AUDIT LGD FLOOR 0% (ANTI-NEGATIVE LGD)",
      snapshotDate,
      bankName,
    },
    data,
  };
}
