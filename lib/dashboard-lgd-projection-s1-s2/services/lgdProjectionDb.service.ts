import { getPool } from "@/lib/db";

export interface AkadItem {
  sandi: string;
  keterangan: string;
}

export interface LgdProjectionFilterData {
  posisiData: string;
  akadList: AkadItem[];
  namaBank: string;
  theme?: any;
}

export async function getLgdProjectionFilters(): Promise<LgdProjectionFilterData> {
  try {
    const pool = await getPool();

    let theme = null;
    try {
      const qTheme = await pool.request().query(`
        select 
          id, theme_name, is_active, color_bg_header, color_text_primary, 
          color_text_muted, color_bg_box, color_border, color_accent, updated_at
        From Ref_Dashboard_Theme 
        where is_active = 1
      `);
      if (qTheme.recordset.length > 0) {
        theme = qTheme.recordset[0];
      }
    } catch (e) {
      console.error("Failed to fetch theme:", e);
    }

    // Fetch Posisi Data
    const qDate = await pool.request().query(`
      SELECT TOP 1 CONVERT(varchar(10), EOMONTH(DATEADD(m,-1,DateNow)), 120) AS DateNow
      FROM Ref_CurrentDate
    `);

    let posisiData = "31-Jul-2026"; // Fallback
    if (qDate.recordset.length > 0 && qDate.recordset[0].DateNow) {
      posisiData = qDate.recordset[0].DateNow;
    }

    // Fetch Jenis Akad
    const qAkad = await pool.request().query(`
      select SANDI, KETERANGAN from Ref_JenisAkad where KETERANGAN is not null
    `);

    const akadList: AkadItem[] = qAkad.recordset.map((row: any) => ({
      sandi: row.SANDI,
      keterangan: row.KETERANGAN
    }));

    // If we want a default "ALL AKAD SYARIAH" option
    if (!akadList.find(a => a.sandi === "ALL")) {
      akadList.unshift({ sandi: "ALL", keterangan: "ALL AKAD SYARIAH" });
    }

    // Fetch Nama Bank
    let namaBank = "PT MADANI INTELSYSDATA"; // Fallback
    try {
      const qBank = await pool.request().query(`select KETERANGAN from Ref_NamaBank`);
      if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
        namaBank = qBank.recordset[0].KETERANGAN;
      }
    } catch (e) {
      console.error("Failed to fetch Ref_NamaBank:", e);
    }

    return {
      posisiData,
      akadList,
      namaBank,
      theme
    };
  } catch (error) {
    console.error("Failed to fetch LGD Projection filters:", error);
    return {
      posisiData: "31-Jul-2026",
      akadList: [{ sandi: "ALL", keterangan: "ALL AKAD SYARIAH" }],
      namaBank: "PT MADANI INTELSYSDATA"
    };
  }
}

export interface WatchlistItem {
  cif: string;
  nomorRekening: string;
  segmen: string;
  exposureAtDefault: string;
  currentExposure: string;
  cashRecovery: string;
  collateralRecovery: string;
  lgdCashRecovery: string;
  lgdCollateralRecovery: string;
  lgdBeforeUnsecuredFloor: string;
  lgdFinal: string;
  status: string;
}

export interface ExecutiveSummaryData {
  totalEad: number;
  projectedAvgLgd: number;
  totalProjectedLoss: number;
  unsecuredFloorAlert: number;
}

export async function getLgdProjectionExecutiveSummary(akad: string, periode: string): Promise<ExecutiveSummaryData> {
  try {
    const pool = await getPool();
    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    let akadFilter = "";
    let akadFilterAlert = "";
    if (akad && akad !== "ALL") {
      akadFilter = "and jenisAkad=@Akad";
      akadFilterAlert = "and jenisAkad=@Akad";
      req.input("Akad", akad);
    }

    const querySummary = `
      select 
       sum(startDefaultBalance) as Total_EAD_Default 
       ,sum(LGDFinalRate*persenProrate) * 100 as Projected_AVG_LGD
       ,sum(evaluationDateBalance-pv_collateral_recovery) as Total_Projected_Loss
      from LGD_Calculation_Detail
      where tanggalLaporan=@PeriodeLaporan ${akadFilter}
    `;

    const qDataSummary = await req.query(querySummary);
    const summaryRow = qDataSummary.recordset.length > 0 ? qDataSummary.recordset[0] : {};

    const totalEad = parseFloat(summaryRow.Total_EAD_Default) || 0;
    const projectedAvgLgd = parseFloat(summaryRow.Projected_AVG_LGD) || 0;
    const totalProjectedLoss = parseFloat(summaryRow.Total_Projected_Loss) || 0;

    const queryAlert = `
      select count(*) as UNSECURED_FLOOR_ALERT 
      from LGD_Calculation_Detail 
      where LGDRate<base_lgd_unsecured and tanggalLaporan=@PeriodeLaporan ${akadFilterAlert}
    `;

    const qDataAlert = await req.query(queryAlert);
    const unsecuredFloorAlert = qDataAlert.recordset.length > 0 ? (parseInt(qDataAlert.recordset[0].UNSECURED_FLOOR_ALERT, 10) || 0) : 0;

    return {
      totalEad,
      projectedAvgLgd,
      totalProjectedLoss,
      unsecuredFloorAlert
    };
  } catch (error) {
    console.error("Failed to fetch LGD Executive Summary:", error);
    return { totalEad: 0, projectedAvgLgd: 0, totalProjectedLoss: 0, unsecuredFloorAlert: 0 };
  }
}

export async function getLgdProjectionWatchlist(akad: string, periode: string): Promise<WatchlistItem[]> {
  try {
    const pool = await getPool();
    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    let query = `
      select cifNo
      ,nomorRekening
      ,c.name as segmen
      ,startDefaultBalance as Exposure_at_Default
      ,evaluationDateBalance as Current_Exposure
      ,pv_cash_recovery as Cash_Recovery
      ,pv_collateral_recovery as Collateral_Recovery
      ,LGDcashRecoveryRate as LGD_Cash_Recovery
      ,LGDcollateralRecoveryRate as LGD_Collateral_Recovery
      ,LGDRate as LGD_Before_Usecured_Floor
      ,LGDFinalRate as LGD_Final
      ,ISNULL(b.Stage,'2') Stage
      from LGD_Calculation_Detail a
      left join Kredit b on a.nomorRekening=b.Nomor_rekening
      left join (select * from segment where KodeForm='LGD') c on a.segmen = c.id
      where tanggalLaporan=@PeriodeLaporan 
    `;

    if (akad && akad !== "ALL") {
      query += ` and a.jenisAkad=@Akad`;
      req.input("Akad", akad);
    }

    const qData = await req.query(query);

    return qData.recordset.map((row: any) => {
      return {
        cif: row.cifNo || "-",
        nomorRekening: row.nomorRekening || "-",
        segmen: row.segmen || "-",
        exposureAtDefault: `Rp ${(parseFloat(row.Exposure_at_Default) || 0).toLocaleString('id-ID')}`,
        currentExposure: `Rp ${(parseFloat(row.Current_Exposure) || 0).toLocaleString('id-ID')}`,
        cashRecovery: `Rp ${(parseFloat(row.Cash_Recovery) || 0).toLocaleString('id-ID')}`,
        collateralRecovery: `Rp ${(parseFloat(row.Collateral_Recovery) || 0).toLocaleString('id-ID')}`,
        lgdCashRecovery: `${((parseFloat(row.LGD_Cash_Recovery) || 0) * 100).toFixed(2)}%`,
        lgdCollateralRecovery: `${((parseFloat(row.LGD_Collateral_Recovery) || 0) * 100).toFixed(2)}%`,
        lgdBeforeUnsecuredFloor: `${((parseFloat(row.LGD_Before_Usecured_Floor) || 0) * 100).toFixed(2)}%`,
        lgdFinal: `${((parseFloat(row.LGD_Final) || 0) * 100).toFixed(2)}%`,
        status: `Stage ${row.Stage || 1}`
      };
    });

  } catch (error) {
    console.error("Failed to fetch LGD Watchlist data:", error);
    return [];
  }
}


export interface DonutDataItem {
  name: string;
  value: number;
  fill: string;
}

export interface DonutChartsData {
  metodeLgd: DonutDataItem[];
  komponenPengurang: DonutDataItem[];
}

export async function getLgdProjectionDonutData(akad: string, periode: string): Promise<DonutChartsData> {
  try {
    const pool = await getPool();
    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    let akadFilterAlert = "";
    if (akad && akad !== "ALL") {
      akadFilterAlert = "and jenisAkad=@Akad";
      req.input("Akad", akad);
    }

    const query1 = `
      select 
      b.lgd_method as Flag
      ,count(*) Jml
      from LGD_Calculation_Detail a
      left join ms_ecl_akad_parameter b on a.jenisAkad=b.akad_code
      where tanggalLaporan=@PeriodeLaporan ${akadFilterAlert}
      group by lgd_method
    `;

    const qData1 = await req.query(query1);
    const rawData1 = qData1.recordset;

    let total1 = 0;
    rawData1.forEach((row: any) => total1 += (parseInt(row.Jml, 10) || 0));

    const colors = ["#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#6366f1", "#38bdf8", "#ef4444"];

    const metodeLgd: DonutDataItem[] = [];
    let colorIdx = 0;
    rawData1.forEach((row: any) => {
      const jml = parseInt(row.Jml, 10) || 0;
      const percentage = total1 > 0 ? (jml / total1) * 100 : 0;
      const value = parseFloat(percentage.toFixed(2));
      if (value > 0) {
        metodeLgd.push({
          name: row.Flag || "UNSECURED_FLOOR",
          value,
          fill: colors[colorIdx % colors.length]
        });
        colorIdx++;
      }
    });

    const query2 = `
      select 'CASH RECOVERY' as Flag, sum(pv_cash_recovery) as Jml from LGD_Calculation_Detail where Flag like '%Cash%' and tanggalLaporan=@PeriodeLaporan ${akadFilterAlert}
      union all
      select 'COLLATERAL RECOVERY' as Flag, sum(pv_cash_recovery) as Jml from LGD_Calculation_Detail where Flag like '%Collateral%' and tanggalLaporan=@PeriodeLaporan ${akadFilterAlert}
    `;

    const qData2 = await req.query(query2);
    const rawData2 = qData2.recordset;

    let total2 = 0;
    rawData2.forEach((row: any) => {
      if (row.Flag) {
        total2 += (parseFloat(row.Jml) || 0);
      }
    });

    const colors2 = ["#8b5cf6", "#f59e0b", "#06b6d4", "#ec4899", "#ef4444", "#10b981", "#3b82f6"];
    const komponenPengurang: DonutDataItem[] = [];
    colorIdx = 0;
    rawData2.forEach((row: any) => {
      if (row.Flag) {
        const jml = parseFloat(row.Jml) || 0;
        const percentage = total2 > 0 ? (jml / total2) * 100 : 0;
        const value = parseFloat(percentage.toFixed(2));
        if (value > 0) {
          komponenPengurang.push({
            name: row.Flag,
            value,
            fill: colors2[colorIdx % colors2.length]
          });
          colorIdx++;
        }
      }
    });

    return {
      metodeLgd: metodeLgd.sort((a, b) => b.value - a.value),
      komponenPengurang: komponenPengurang.sort((a, b) => b.value - a.value)
    };
  } catch (error) {
    console.error("Failed to fetch LGD Donut data:", error);
    return { metodeLgd: [], komponenPengurang: [] };
  }
}

export interface ChartBData {
  ead: number;
  eadCashRecovery: number;
  cashRecovery: number;
  selisihCashRecovery: number;
  eadCollateralRecovery: number;
  collateralRecovery: number;
  selisihCollateralRecovery: number;
  eadServiceProvider: number;
  nominalAsuransi: number;
  selisihAsuransi: number;
  directCostHaircut: number;
  selisihDcHaircut: number;
}

export async function getLgdProjectionChartBData(akad: string, periode: string): Promise<ChartBData> {
  try {
    const pool = await getPool();
    const akadFilterSimulasi = (akad && akad !== "ALL") ? `and Jenis_Akad=@Akad` : "";
    const akadFilterCash = (akad && akad !== "ALL") ? `and jenisAkad=@Akad` : "";

    let query = `
      select 
       sum(isnull(startDefaultBalance,0)) as Total_EAD_Default 
      ,sum(isnull(pv_cash_recovery,0)) as Recovery
      ,sum(isnull(startDefaultBalance,0)-isnull(pv_cash_recovery,0)) as Selisih
      ,'CASH RECOVERY' as Flag
      from LGD_Calculation_Detail where tanggalLaporan=@PeriodeLaporan ${akadFilterCash}

      union all

      select 
       sum(isnull(evaluationDateBalance,0)) as Total_EAD_Default 
      ,sum(isnull(PV_Collateral_Recovery,0)) as Recovery
      ,sum(isnull(evaluationDateBalance,0)-isnull(PV_Collateral_Recovery,0)) as Selisih
      ,'COLLATERAL RECOVERY' as Flag
      from LGD_Calculation_Detail where tanggalLaporan=@PeriodeLaporan ${akadFilterCash}

      union all

      select 
       sum(isnull(evaluationDateBalance,0)-isnull(PV_Collateral_Recovery,0)) as Total_EAD_Default 
      ,sum(isnull(Nominal_Asuransi,0)) as Recovery
      ,sum(isnull(evaluationDateBalance,0)-isnull(PV_Collateral_Recovery,0)-isnull(Nominal_Asuransi,0)) as Selisih
      ,'SERVICE PROVIDER' as Flag
      from LGD_Calculation_Detail a
      left join (select Nomor_Rekening,sum(Nominal_Asuransi) Nominal_Asuransi from LGD_Collateral_Recovery group by Nomor_Rekening) b on a.nomorRekening=b.Nomor_Rekening
      where tanggalLaporan=@PeriodeLaporan ${akadFilterCash}
    `;

    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    if (akad && akad !== "ALL") {
      req.input("Akad", akad);
    }

    const qData = await req.query(query);

    let chartBData: ChartBData = {
      ead: 0,
      eadCashRecovery: 0,
      cashRecovery: 0,
      selisihCashRecovery: 0,
      eadCollateralRecovery: 0,
      collateralRecovery: 0,
      selisihCollateralRecovery: 0,
      eadServiceProvider: 0,
      nominalAsuransi: 0,
      selisihAsuransi: 0,
      directCostHaircut: 0,
      selisihDcHaircut: 0
    };

    if (qData.recordset && qData.recordset.length > 0) {
      qData.recordset.forEach((row: any) => {
        const ead = parseFloat(row.Total_EAD_Default) || 0;
        const rec = parseFloat(row.Recovery) || 0;
        const sel = parseFloat(row.Selisih) || 0;

        if (row.Flag === 'CASH RECOVERY') {
          chartBData.eadCashRecovery = ead;
          chartBData.cashRecovery = rec;
          chartBData.selisihCashRecovery = sel;
        } else if (row.Flag === 'COLLATERAL RECOVERY') {
          chartBData.eadCollateralRecovery = ead;
          chartBData.collateralRecovery = rec;
          chartBData.selisihCollateralRecovery = sel;
        } else if (row.Flag === 'SERVICE PROVIDER') {
          chartBData.eadServiceProvider = ead;
          chartBData.nominalAsuransi = rec;
          chartBData.selisihAsuransi = sel;
        }
      });
      return chartBData;
    }

    return {
      ead: 0, eadCashRecovery: 0, cashRecovery: 0, selisihCashRecovery: 0, 
      eadCollateralRecovery: 0, collateralRecovery: 0, selisihCollateralRecovery: 0, 
      eadServiceProvider: 0, nominalAsuransi: 0, selisihAsuransi: 0,
      directCostHaircut: 0, selisihDcHaircut: 0
    };
  } catch (error: any) {
    console.error("Failed to fetch LGD Chart B data:", error);
    try {
      require('fs').writeFileSync('scratch/chartB_error.txt', error.toString() + "\n" + (error.stack || ""));
    } catch (e) { }
    return {
      ead: 0, eadCashRecovery: 0, cashRecovery: 0, selisihCashRecovery: 0, 
      eadCollateralRecovery: 0, collateralRecovery: 0, selisihCollateralRecovery: 0, 
      eadServiceProvider: 0, nominalAsuransi: 0, selisihAsuransi: 0,
      directCostHaircut: 0, selisihDcHaircut: 0
    };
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
