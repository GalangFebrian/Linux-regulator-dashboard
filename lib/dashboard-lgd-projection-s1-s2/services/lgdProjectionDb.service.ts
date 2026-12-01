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

    // Fetch Posisi Data
    const qDate = await pool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
       from ref_currentdate limit 1
    `);

    let posisiData = "2025-12-31"; // Fallback
    if (qDate.rows.length > 0 && qDate.rows[0].datenow) {
      posisiData = qDate.rows[0].datenow;
    }

    // Fetch Jenis Akad
    const qAkad = await pool.query(`
      select sandi, keterangan from ref_jenisakad where keterangan is not null
    `);

    const akadList: AkadItem[] = qAkad.rows.map((row: any) => ({
      sandi: row.sandi,
      keterangan: row.keterangan
    }));

    // If we want a default "ALL AKAD SYARIAH" option
    if (!akadList.find(a => a.sandi === "ALL")) {
      akadList.unshift({ sandi: "ALL", keterangan: "ALL AKAD SYARIAH" });
    }

    // Fetch Nama Bank
    let namaBank = "PT MADANI INTELSYSDATA"; // Fallback
    try {
      const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
        namaBank = qBank.rows[0].keterangan;
      }
    } catch (e) {
      console.error("Failed to fetch ref_namabank:", e);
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
      posisiData: "2025-12-31",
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
    const params: any[] = [periode];
    let akadFilter = "";

    if (akad && akad !== "ALL") {
      params.push(akad);
      akadFilter = "and jenisakad = $2";
    }

    const querySummary = `
      select 
       sum(startdefaultbalance) as total_ead_default 
       ,sum(lgdfinalrate * persenprorate) * 100 as projected_avg_lgd
       ,sum(evaluationdatebalance - pv_collateral_recovery) as total_projected_loss
      from lgd_calculation_detail
      where to_char(tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilter}
    `;

    const qDataSummary = await pool.query(querySummary, params);
    const summaryRow = qDataSummary.rows.length > 0 ? qDataSummary.rows[0] : {};

    const totalEad = parseFloat(summaryRow.total_ead_default) || 0;
    const projectedAvgLgd = parseFloat(summaryRow.projected_avg_lgd) || 0;
    const totalProjectedLoss = parseFloat(summaryRow.total_projected_loss) || 0;

    const queryAlert = `
      select count(*) as unsecured_floor_alert 
      from lgd_calculation_detail 
      where lgdrate < base_lgd_unsecured and to_char(tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilter}
    `;

    const qDataAlert = await pool.query(queryAlert, params);
    const unsecuredFloorAlert = qDataAlert.rows.length > 0 ? (parseInt(qDataAlert.rows[0].unsecured_floor_alert, 10) || 0) : 0;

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
    const params: any[] = [periode];

    let query = `
      select cifno
      ,nomorrekening
      ,c.name as segmen
      ,startdefaultbalance as exposure_at_default
      ,evaluationdatebalance as current_exposure
      ,pv_cash_recovery as cash_recovery
      ,pv_collateral_recovery as collateral_recovery
      ,lgdcashrecoveryrate as lgd_cash_recovery
      ,lgdcollateralrecoveryrate as lgd_collateral_recovery
      ,lgdrate as lgd_before_usecured_floor
      ,lgdfinalrate as lgd_final
      ,coalesce(b.stage, '2') as stage
      from lgd_calculation_detail a
      left join kredit b on a.nomorrekening = b.nomor_rekening
      left join (select * from segment where kodeform = 'LGD') c on a.segmen::text = c.id::text
      where to_char(a.tanggallaporan, 'YYYY-MM-DD') = $1 
    `;

    if (akad && akad !== "ALL") {
      params.push(akad);
      query += ` and a.jenisakad = $2`;
    }

    const qData = await pool.query(query, params);

    return qData.rows.map((row: any) => {
      return {
        cif: row.cifno || "-",
        nomorRekening: row.nomorrekening || "-",
        segmen: row.segmen || "-",
        exposureAtDefault: `Rp ${(parseFloat(row.exposure_at_default) || 0).toLocaleString('id-ID')}`,
        currentExposure: `Rp ${(parseFloat(row.current_exposure) || 0).toLocaleString('id-ID')}`,
        cashRecovery: `Rp ${(parseFloat(row.cash_recovery) || 0).toLocaleString('id-ID')}`,
        collateralRecovery: `Rp ${(parseFloat(row.collateral_recovery) || 0).toLocaleString('id-ID')}`,
        lgdCashRecovery: `${((parseFloat(row.lgd_cash_recovery) || 0) * 100).toFixed(2)}%`,
        lgdCollateralRecovery: `${((parseFloat(row.lgd_collateral_recovery) || 0) * 100).toFixed(2)}%`,
        lgdBeforeUnsecuredFloor: `${((parseFloat(row.lgd_before_usecured_floor) || 0) * 100).toFixed(2)}%`,
        lgdFinal: `${((parseFloat(row.lgd_final) || 0) * 100).toFixed(2)}%`,
        status: `Stage ${row.stage || 1}`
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
    const params: any[] = [periode];

    let akadFilterA = "";
    let akadFilterSimple = "";
    if (akad && akad !== "ALL") {
      params.push(akad);
      akadFilterA = "and a.jenisakad = $2";
      akadFilterSimple = "and jenisakad = $2";
    }

    const query1 = `
      select 
      b.lgd_method as flag
      ,count(*) as jml
      from lgd_calculation_detail a
      left join ms_ecl_akad_parameter b on a.jenisakad = b.akad_code
      where to_char(a.tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilterA}
      group by b.lgd_method
    `;

    const qData1 = await pool.query(query1, params);
    const rawData1 = qData1.rows;

    let total1 = 0;
    rawData1.forEach((row: any) => total1 += (parseInt(row.jml, 10) || 0));

    const colors = ["#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#6366f1", "#38bdf8", "#ef4444"];

    const metodeLgd: DonutDataItem[] = [];
    let colorIdx = 0;
    rawData1.forEach((row: any) => {
      const jml = parseInt(row.jml, 10) || 0;
      const percentage = total1 > 0 ? (jml / total1) * 100 : 0;
      const value = parseFloat(percentage.toFixed(2));
      if (value > 0) {
        metodeLgd.push({
          name: row.flag || "UNSECURED_FLOOR",
          value,
          fill: colors[colorIdx % colors.length]
        });
        colorIdx++;
      }
    });

    const query2 = `
      select 'CASH RECOVERY' as flag, sum(pv_cash_recovery) as jml from lgd_calculation_detail where flag like '%Cash%' and to_char(tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilterSimple}
      union all
      select 'COLLATERAL RECOVERY' as flag, sum(pv_cash_recovery) as jml from lgd_calculation_detail where flag like '%Collateral%' and to_char(tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilterSimple}
    `;

    const qData2 = await pool.query(query2, params);
    const rawData2 = qData2.rows;

    let total2 = 0;
    rawData2.forEach((row: any) => {
      if (row.flag) {
        total2 += (parseFloat(row.jml) || 0);
      }
    });

    const colors2 = ["#8b5cf6", "#f59e0b", "#06b6d4", "#ec4899", "#ef4444", "#10b981", "#3b82f6"];
    const komponenPengurang: DonutDataItem[] = [];
    colorIdx = 0;
    rawData2.forEach((row: any) => {
      if (row.flag) {
        const jml = parseFloat(row.jml) || 0;
        const percentage = total2 > 0 ? (jml / total2) * 100 : 0;
        const value = parseFloat(percentage.toFixed(2));
        if (value > 0) {
          komponenPengurang.push({
            name: row.flag,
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
    const params: any[] = [periode];

    let akadFilter = "";
    let akadFilterA = "";
    if (akad && akad !== "ALL") {
      params.push(akad);
      akadFilter = "and jenisakad = $2";
      akadFilterA = "and a.jenisakad = $2";
    }

    const query = `
      select 
       sum(coalesce(startdefaultbalance, 0)) as total_ead_default 
      ,sum(coalesce(pv_cash_recovery, 0)) as recovery
      ,sum(coalesce(startdefaultbalance, 0) - coalesce(pv_cash_recovery, 0)) as selisih
      ,'CASH RECOVERY' as flag
      from lgd_calculation_detail where to_char(tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilter}

      union all

      select 
       sum(coalesce(evaluationdatebalance, 0)) as total_ead_default 
      ,sum(coalesce(pv_collateral_recovery, 0)) as recovery
      ,sum(coalesce(evaluationdatebalance, 0) - coalesce(pv_collateral_recovery, 0)) as selisih
      ,'COLLATERAL RECOVERY' as flag
      from lgd_calculation_detail where to_char(tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilter}

      union all

      select 
       sum(coalesce(evaluationdatebalance, 0) - coalesce(pv_collateral_recovery, 0)) as total_ead_default 
      ,sum(coalesce(nominal_asuransi, 0)) as recovery
      ,sum(coalesce(evaluationdatebalance, 0) - coalesce(pv_collateral_recovery, 0) - coalesce(nominal_asuransi, 0)) as selisih
      ,'SERVICE PROVIDER' as flag
      from lgd_calculation_detail a
      left join (select nomor_rekening, sum(nominal_asuransi) as nominal_asuransi from lgd_collateral_recovery group by nomor_rekening) b on a.nomorrekening = b.nomor_rekening
      where to_char(a.tanggallaporan, 'YYYY-MM-DD') = $1 ${akadFilterA}
    `;

    const qData = await pool.query(query, params);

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

    if (qData.rows && qData.rows.length > 0) {
      qData.rows.forEach((row: any) => {
        const ead = parseFloat(row.total_ead_default) || 0;
        const rec = parseFloat(row.recovery) || 0;
        const sel = parseFloat(row.selisih) || 0;

        if (row.flag === 'CASH RECOVERY') {
          chartBData.eadCashRecovery = ead;
          chartBData.cashRecovery = rec;
          chartBData.selisihCashRecovery = sel;
        } else if (row.flag === 'COLLATERAL RECOVERY') {
          chartBData.eadCollateralRecovery = ead;
          chartBData.collateralRecovery = rec;
          chartBData.selisihCollateralRecovery = sel;
        } else if (row.flag === 'SERVICE PROVIDER') {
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
