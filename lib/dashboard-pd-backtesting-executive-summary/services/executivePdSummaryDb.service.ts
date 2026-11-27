import { getPool } from "@/lib/db";
import {
  BannerSeverity,
  DashboardTheme,
  DfMode,
  ExecutivePdSummaryData,
  FairnessStatus,
  HlGlobalStatus,
} from "@/lib/dashboard-pd-backtesting-executive-summary/types/executivePdSummary";

interface SqlSummaryMartRow {
  tgl_validasi?: unknown;
  tgl_cohort_awal?: unknown;
  df_mode?: unknown;
  hl_chi_square_stat?: unknown;
  hl_p_value_global?: unknown;
  hl_status_global?: unknown;
  total_buckets_tested?: unknown;
  bucket_green_count?: unknown;
  bucket_amber_count?: unknown;
  bucket_red_count?: unknown;
  total_performing_t12_n?: unknown;
  total_expected_default_e?: unknown;
  total_actual_default_d?: unknown;
  avg_predicted_pd_pct?: unknown;
  observed_default_rate_pct?: unknown;
  flag_real_sector_only?: unknown;
  flag_gl_readonly?: unknown;
  profit_sharing_fairness_status?: unknown;
  red_bucket_summary?: unknown;
  auto_action_recommendation?: unknown;
  generated_at?: unknown;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function subtractTwelveMonths(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return "2025-10-31";
  }
  const [year, month, day] = parts;
  const targetYear = year - 1;
  const maxDaysInMonth = new Date(Date.UTC(targetYear, month, 0)).getUTCDate();
  const safeDay = Math.min(day, maxDaysInMonth);
  return `${targetYear}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
}

function formatIndonesianDate(dateStr: string): string {
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  const monthName = months[month - 1] || "";
  return `${String(day).padStart(2, "0")} ${monthName} ${year}`;
}

function normalizeHlStatus(val: unknown): HlGlobalStatus {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (upper === "PASSED" || upper === "FAILED") return upper;
  return "INSUFFICIENT_DATA";
}

function normalizeFairnessStatus(val: unknown): FairnessStatus {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (upper.includes("OVER-CONSERVATIVE")) return "OVER-CONSERVATIVE";
  if (upper.includes("UNDERSTATED")) return "UNDERSTATED (RISIKO MODAL)";
  return "SEIMBANG (ADIL)";
}

export async function getThemeFromDB(): Promise<DashboardTheme | null> {
  try {
    const pool = await getPool();
    const result = await pool.query(
      `SELECT * FROM ref_dashboard_theme WHERE is_active = true`
    );
    if (result.rows && result.rows.length > 0) {
      return result.rows[0] as DashboardTheme;
    }
  } catch (error) {
    console.warn("Failed to fetch theme", error);
  }
  return null;
}

async function hasHosmerLemeshowSourceForMode(
  pool: any,
  targetDate: string,
  dfMode: DfMode
): Promise<boolean> {
  const result = await pool
    .request()
    .input("CutoffDate", targetDate)
    .input("DfMode", dfMode)
    .query(`
      SELECT 1 AS existsflag
      FROM fact_pd_backtest_hosmer_lemeshow
      WHERE CAST(tgl_validasi AS DATE) = CAST(@CutoffDate AS DATE)
        AND segmen_produk = 'ALL_PORTFOLIO'
        AND df_mode = @DfMode
      LIMIT 1
    `);
  return Boolean(result.rows && result.rows.length > 0);
}

export async function refreshExecutivePdSummarySnapshot(
  targetDate: string,
  dfMode: DfMode
): Promise<{ refreshed: boolean; reason?: string }> {
  const pool = await getPool();
  const hasSource = await hasHosmerLemeshowSourceForMode(
    pool,
    targetDate,
    dfMode
  );
  if (!hasSource) {
    return {
      refreshed: false,
      reason: `Data sumber Hosmer-Lemeshow untuk periode ${targetDate} dengan mode ${dfMode} tidak tersedia di tabel fact_pd_backtest_hosmer_lemeshow.`,
    };
  }

  try {
    await pool
      .request()
      .input("TargetDate", targetDate)
      .input("DfMode", dfMode)
      .query(
        `CALL sp_refresh_exec_pd_calibration_summary(CAST(@TargetDate AS DATE), CAST(@DfMode AS VARCHAR))`
      );
  } catch (err: unknown) {
    // Fallback if migrated as a PostgreSQL FUNCTION instead of PROCEDURE (42809 = wrong_object_type)
    if ((err as { code?: string })?.code === "42809") {
      await pool
        .request()
        .input("TargetDate", targetDate)
        .input("DfMode", dfMode)
        .query(
          `SELECT sp_refresh_exec_pd_calibration_summary(CAST(@TargetDate AS DATE), CAST(@DfMode AS VARCHAR))`
        );
    } else {
      throw err;
    }
  }

  return { refreshed: true };
}

async function querySummaryRow(
  pool: any,
  targetDate: string,
  dfMode: DfMode
): Promise<SqlSummaryMartRow | null> {
  const result = await pool
    .request()
    .input("CutoffDate", targetDate)
    .input("DfMode", dfMode)
    .query(`
      SELECT
          TO_CHAR(tgl_validasi, 'YYYY-MM-DD') AS tgl_validasi,
          TO_CHAR(tgl_cohort_awal, 'YYYY-MM-DD') AS tgl_cohort_awal,
          df_mode,
          hl_chi_square_stat,
          hl_p_value_global,
          hl_status_global,
          total_buckets_tested,
          bucket_green_count,
          bucket_amber_count,
          bucket_red_count,
          total_performing_t12_n,
          total_expected_default_e,
          total_actual_default_d,
          avg_predicted_pd_pct,
          observed_default_rate_pct,
          flag_real_sector_only,
          flag_gl_readonly,
          profit_sharing_fairness_status,
          red_bucket_summary,
          auto_action_recommendation,
          TO_CHAR(generated_at, 'YYYY-MM-DD HH24:MI:SS') AS generated_at
      FROM dm_exec_pd_calibration_summary
      WHERE CAST(tgl_validasi AS DATE) = CAST(@CutoffDate AS DATE)
        AND df_mode = @DfMode
    `);

  if (result.rows && result.rows.length > 0) {
    return result.rows[0] as SqlSummaryMartRow;
  }
  return null;
}

export async function getExecutivePdSummaryData(
  tanggalFilter?: string,
  dfModeFilter?: string
): Promise<ExecutivePdSummaryData> {
  let bankName = "PT MADANI INTELSYSDATA";
  let theme: DashboardTheme | null = null;
  let tanggalPosisiData = tanggalFilter || "";

  const dfMode: DfMode =
    (dfModeFilter || "").trim().toUpperCase() === "IN_SAMPLE"
      ? "IN_SAMPLE"
      : "OUT_OF_SAMPLE";

  let row: SqlSummaryMartRow | null = null;

  try {
    const pool = await getPool();

    // 1. Theme / Warna Background (ref_dashboard_theme)
    try {
      const qTheme = await pool.query(
        `SELECT * FROM ref_dashboard_theme WHERE is_active = true`
      );
      if (qTheme.rows && qTheme.rows.length > 0) {
        theme = qTheme.rows[0] as DashboardTheme;
      }
    } catch (e) {
      console.warn("Failed to fetch theme", e);
    }

    // 2. Nama PT (ref_namabank)
    try {
      const qBank = await pool.query(
        `SELECT keterangan FROM ref_namabank LIMIT 1`
      );
      if (
        qBank.rows &&
        qBank.rows.length > 0 &&
        (qBank.rows[0].KETERANGAN ?? qBank.rows[0].keterangan)
      ) {
        bankName = String(
          qBank.rows[0].KETERANGAN ?? qBank.rows[0].keterangan
        );
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // 3. Tanggal Uji / Periode Data (ambil tanggal terbaru dari data; fallback hari ini)
    if (!tanggalPosisiData) {
      try {
        const qDateMart = await pool
          .request()
          .input("DfMode", dfMode)
          .query(`
            SELECT TO_CHAR(MAX(tgl_validasi), 'YYYY-MM-DD') AS maxdate
            FROM dm_exec_pd_calibration_summary
            WHERE df_mode = @DfMode
              AND (hl_status_global IN ('PASSED', 'FAILED') OR hl_p_value_global IS NOT NULL)
          `);
        if (
          qDateMart.rows &&
          qDateMart.rows.length > 0 &&
          (qDateMart.rows[0].MaxDate ?? qDateMart.rows[0].maxdate)
        ) {
          tanggalPosisiData = String(
            qDateMart.rows[0].MaxDate ?? qDateMart.rows[0].maxdate
          );
        } else {
          const qDateFact = await pool
            .request()
            .input("DfMode", dfMode)
            .query(`
              SELECT TO_CHAR(MAX(tgl_validasi), 'YYYY-MM-DD') AS maxdate
              FROM fact_pd_backtest_hosmer_lemeshow
              WHERE segmen_produk = 'ALL_PORTFOLIO'
                AND df_mode = @DfMode
            `);
          if (
            qDateFact.rows &&
            qDateFact.rows.length > 0 &&
            (qDateFact.rows[0].MaxDate ?? qDateFact.rows[0].maxdate)
          ) {
            tanggalPosisiData = String(
              qDateFact.rows[0].MaxDate ?? qDateFact.rows[0].maxdate
            );
          }
        }
      } catch (e) {
        console.warn(
          "Failed to fetch latest tgl_validasi, using today date",
          e
        );
      }
    }

    if (!tanggalPosisiData) {
      tanggalPosisiData = getTodayDateString();
    }

    // 4. SELECT Snapshot dari Data Mart (READ-ONLY — tidak membuat data mode df lain secara otomatis)
    try {
      row = await querySummaryRow(pool, tanggalPosisiData, dfMode);
      if (
        row &&
        normalizeHlStatus(row.hl_status_global) === "INSUFFICIENT_DATA" &&
        (row.hl_p_value_global === null || row.hl_p_value_global === undefined)
      ) {
        const hasHlSource = await hasHosmerLemeshowSourceForMode(
          pool,
          tanggalPosisiData,
          dfMode
        );
        if (!hasHlSource) {
          // Abaikan baris orphan dari mode df yang tidak memiliki data Hosmer-Lemeshow di tabel sumber
          row = null;
        }
      }
    } catch (qErr) {
      console.warn(
        "Failed to query dm_exec_pd_calibration_summary",
        qErr
      );
    }
  } catch (e) {
    console.warn("Database connection unavailable", e);
  }

  if (!tanggalPosisiData) {
    tanggalPosisiData = getTodayDateString();
  }

  if (row) {
    const tanggalCohortAwal = row.tgl_cohort_awal
      ? String(row.tgl_cohort_awal)
      : subtractTwelveMonths(tanggalPosisiData);

    const hlStatus = normalizeHlStatus(row.hl_status_global);
    const hlPValue =
      row.hl_p_value_global !== null && row.hl_p_value_global !== undefined
        ? Number(row.hl_p_value_global)
        : null;
    const hlChi2 =
      row.hl_chi_square_stat !== null && row.hl_chi_square_stat !== undefined
        ? Number(row.hl_chi_square_stat)
        : null;

    const totalBuckets = Number(row.total_buckets_tested ?? 0);
    const green = Number(row.bucket_green_count ?? 0);
    const amber = Number(row.bucket_amber_count ?? 0);
    const red = Number(row.bucket_red_count ?? 0);

    const totalN = Number(row.total_performing_t12_n ?? 0);
    const totalE = Number(row.total_expected_default_e ?? 0);
    const totalD = Number(row.total_actual_default_d ?? 0);
    const avgPdPct = Number(row.avg_predicted_pd_pct ?? 0);
    const odrPct = Number(row.observed_default_rate_pct ?? 0);
    const varianceDMinusE = Number((totalD - totalE).toFixed(2));
    const predToActualRatio =
      totalD > 0 ? Number((totalE / totalD).toFixed(2)) : 0;

    const hlPassed = hlStatus === "PASSED";
    let severity: BannerSeverity = "HEALTHY";
    if (!hlPassed && red > 0) {
      severity = "CRITICAL";
    } else if (red > 0 || !hlPassed) {
      severity = "WARNING";
    } else if (amber > 0) {
      severity = "MONITOR";
    }

    const fairnessStatus = normalizeFairnessStatus(
      row.profit_sharing_fairness_status
    );

    const generatedAt = row.generated_at ? `${String(row.generated_at)} WIB` : "-";

    return {
      meta: {
        bankName,
        tanggalPosisiData,
        tanggalCohortAwal,
        dfMode,
        generatedAt,
        tanggalCetak: formatIndonesianDate(tanggalPosisiData),
        hasData: true,
        isDefaultData: false,
      },
      kpiGlobalCalibration: {
        hosmerLemeshowStatus: hlStatus,
        hosmerLemeshowPValue: hlPValue,
        hosmerLemeshowChi2: hlChi2,
        degreesOfFreedom: dfMode === "IN_SAMPLE" ? 8 : 10,
        alphaThreshold: 0.05,
        binomialTrafficLight: {
          totalBuckets,
          green,
          amber,
          red,
        },
      },
      cohort12mSummary: {
        totalPerformingStage1T12: totalN,
        totalExpectedDefaultE: totalE,
        totalActualDefaultD: totalD,
        avgPredictedPdPct: avgPdPct,
        observedDefaultRatePct: odrPct,
        varianceDMinusE,
        predToActualRatio,
      },
      shariaGovernance: {
        realSectorProbabilityOnly:
          row.flag_real_sector_only === true ||
          Number(row.flag_real_sector_only ?? 1) === 1,
        realSectorNote:
          "Pengujian murni berbasis probabilitas gagal bayar sektor riil (bebas asumsi bunga majemuk/riba dan gharar).",
        readOnlyZeroGlImpact:
          row.flag_gl_readonly === true ||
          Number(row.flag_gl_readonly ?? 1) === 1,
        glImpactNote:
          "Mode analitik READ-ONLY; tidak mengubah jurnal pembukuan CKPN berjalan di General Ledger.",
        profitSharingFairnessStatus: fairnessStatus,
        fairnessNote: `Rasio Prediksi/Realisasi = ${predToActualRatio
          .toFixed(2)
          .replace(".", ",")} (koridor proporsional Syariah: 0,85 – 1,20).`,
      },
      actionRecommendationBanner: {
        severity,
        redBuckets: row.red_bucket_summary
          ? String(row.red_bucket_summary)
          : null,
        message: String(row.auto_action_recommendation ?? ""),
        actionHint: "",
      },
      theme,
    };
  }

  // Empty-state fallback when snapshot & source fact tables have no data for this period
  const fallbackCohortDate = subtractTwelveMonths(tanggalPosisiData);
  return {
    meta: {
      bankName,
      tanggalPosisiData,
      tanggalCohortAwal: fallbackCohortDate,
      dfMode,
      generatedAt: "-",
      tanggalCetak: formatIndonesianDate(tanggalPosisiData),
      hasData: false,
      isDefaultData: false,
    },
    kpiGlobalCalibration: {
      hosmerLemeshowStatus: "INSUFFICIENT_DATA",
      hosmerLemeshowPValue: null,
      hosmerLemeshowChi2: null,
      degreesOfFreedom: dfMode === "IN_SAMPLE" ? 8 : 10,
      alphaThreshold: 0.05,
      binomialTrafficLight: {
        totalBuckets: 0,
        green: 0,
        amber: 0,
        red: 0,
      },
    },
    cohort12mSummary: {
      totalPerformingStage1T12: 0,
      totalExpectedDefaultE: 0,
      totalActualDefaultD: 0,
      avgPredictedPdPct: 0,
      observedDefaultRatePct: 0,
      varianceDMinusE: 0,
      predToActualRatio: 0,
    },
    shariaGovernance: {
      realSectorProbabilityOnly: false,
      realSectorNote: "",
      readOnlyZeroGlImpact: false,
      glImpactNote: "",
      profitSharingFairnessStatus: "SEIMBANG (ADIL)",
      fairnessNote: "",
    },
    actionRecommendationBanner: {
      severity: "MONITOR",
      redBuckets: null,
      message: `Data PD Backtesting tidak tersedia untuk periode ${tanggalPosisiData} dengan mode ${dfMode}.`,
      actionHint: "",
    },
    theme,
  };
}
