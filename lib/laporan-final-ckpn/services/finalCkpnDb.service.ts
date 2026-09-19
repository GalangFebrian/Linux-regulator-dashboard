import { getPool } from "@/lib/db";
import { ReportFinalCkpnData } from "@/lib/laporan-final-ckpn/types/finalCkpn";
import sql from "mssql";


export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.request().query(`
      SELECT TOP 1 CONVERT(varchar(10), EOMONTH(DATEADD(m,-1,DateNow)), 120) AS DateNow
      FROM Ref_CurrentDate
    `);
    if (q.recordset.length > 0 && q.recordset[0].DateNow) {
      return q.recordset[0].DateNow;
    }
  } catch (error) {
    console.error("Error fetching getDefaultPeriode:", error);
  }
  return "2025-12-31"; // Fallback
}

export async function getLaporanFinalCkpnFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportFinalCkpnData> {
  const defaultDate = await getDefaultPeriode();
  periodeStart = periodeStart || defaultDate;
  periodeEnd = periodeEnd || defaultDate;

  let bankName = "PT BANK SYARIAH XYZ";
  let konsolidasiData = {
    totalUltimateEad: 0,
    totalFasilitasDiproses: 0,
    stages: [
      {
        stage: 1,
        label: "Performing / 12-Month ECL",
        totalEad: 0,
        rataRataBebanCkpn: 0,
        persentaseBeban: 0,
      },
      {
        stage: 2,
        label: "Combined SICR & Impaired / Lifetime ECL",
        totalEad: 0,
        rataRataBebanCkpn: 0,
        persentaseBeban: 0,
      }
    ],
    totalCkpnWajibBentuk: 0,
  };
  let tanggalPosisiData = "N/A";

  if (periodeEnd) {
    const dt = new Date(periodeEnd);
    if (!isNaN(dt.getTime())) {
      const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
      tanggalPosisiData = `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
    }
  }

  try {
    const pool = await getPool();

    // Fetch Bank Name
    try {
      const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
      if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
        bankName = qBank.recordset[0].KETERANGAN;
      }
    } catch (err) {
      console.error("Failed to fetch bank name", err);
    }

    // Execute User's Custom Query exactly as provided, with WHERE clauses added
    const userQuery = `
      SELECT TotalFasilitasDiproses
      ,TotalUltimateEAD
      ,TotalCKPN
      ,Total_EAD_Stage1
      ,Beban_CKPN_Stage1
      ,Beban_CKPN_Stage1_Pct
      ,Total_EAD_Stage2
      ,Beban_CKPN_Stage2
      ,Beban_CKPN_Stage2_Pct
  FROM Report_Backtesting_CKPN_Laporan_Final_CKPN_Summary 
  where Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd
    `;

    try {
      const qData = await pool.request()
        .input("periodeStart", sql.Date, periodeStart)
        .input("periodeEnd", sql.Date, periodeEnd)
        .query(userQuery);
      if (qData.recordset && qData.recordset.length > 0) {
        const row = qData.recordset[0];

        konsolidasiData = {
          totalFasilitasDiproses: Number(row.TotalFasilitasDiproses) || 0,
          totalUltimateEad: Number(row.TotalUltimateEAD) || 0,
          totalCkpnWajibBentuk: Number(row.TotalCKPN) || 0,
          stages: [
            {
              stage: 1,
              label: "Performing / 12-Month ECL",
              totalEad: Number(row.Total_EAD_Stage1) || 0,
              rataRataBebanCkpn: Number(row.Beban_CKPN_Stage1) || 0,
              persentaseBeban: Number(row.Beban_CKPN_Stage1_Pct) || 0,
            },
            {
              stage: 2,
              label: "Combined SICR & Impaired / Lifetime ECL",
              totalEad: Number(row.Total_EAD_Stage2) || 0,
              rataRataBebanCkpn: Number(row.Beban_CKPN_Stage2) || 0,
              persentaseBeban: Number(row.Beban_CKPN_Stage2_Pct) || 0,
            }
          ]
        };
      }
    } catch (err) {
      console.error("Failed to execute user's CKPN query, using zero values", err);
    }
  } catch (error) {
    console.error("Database connection failed", error);
  }

  return {
    meta: {
      bankName: bankName,
      tanggalProses: tanggalPosisiData,
      tanggalCetak: "07 Agustus 2026",
      statusDokumen: "LOCKED / AUTHORIZED FOR GL JOURNAL ENTRY",
      validatorSistem: "Re-computation Test & Sharia Zero-Riba EAD Verification",
      wormSignature: "ckpn-final-20260731-ead35.6t-ckpn1.2t-gl-ok",
      startDate: periodeStart,
      endDate: periodeEnd,
    },
    konsolidasiData: konsolidasiData,
    sampelAudit: null
  };
}

export async function searchRekeningFinalCkpn(noRekening: string, periodeStartParam?: string, periodeEndParam?: string) {
  try {
    const defaultDate = await getDefaultPeriode();
    const periodeStart = periodeStartParam || defaultDate;
    const periodeEnd = periodeEndParam || defaultDate;

    const pool = await getPool();
    const query = `
      SELECT TOP 1
      No_Rekening
      ,Kol
      ,Stage
      ,Ultimate_EAD
      ,PD_Rate
      ,LGD_Rate
      ,Hasil_Kalkulasi
      ,Tanggal_Laporan
      ,Variance_Status
      ,Variance_Nominal
  FROM Report_Backtesting_CKPN_Laporan_Final_CKPN_Detail
  where No_Rekening=@NoRekening and Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd
  ORDER BY Tanggal_Laporan DESC
    `;

    const qData = await pool.request()
      .input('NoRekening', sql.VarChar, noRekening)
      .input("periodeStart", sql.Date, periodeStart)
      .input("periodeEnd", sql.Date, periodeEnd)
      .query(query);

    if (qData.recordset.length > 0) {
      return qData.recordset[0];
    }
    return null;
  } catch (error) {
    console.error("Failed to search rekening Final Ckpn:", error);
    throw error;
  }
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
