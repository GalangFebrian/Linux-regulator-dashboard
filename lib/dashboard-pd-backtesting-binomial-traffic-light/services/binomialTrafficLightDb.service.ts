import { getPool } from "@/lib/db";
import {
  BinomialBucketRow,
  BinomialDiagnosticNote,
  BinomialSegmentSummary,
  BinomialTrafficLightDashboardData,
  CohortAuditAccountRow,
  DashboardTheme,
  SegmentOption,
  ShariaConservatismFlag,
  TrafficLightStatus,
} from "@/lib/dashboard-pd-backtesting-binomial-traffic-light/types/binomialTrafficLight";

export const DEFAULT_SEGMENT_OPTIONS: SegmentOption[] = [
  { id: "KORPORASI", name: "KORPORASI", rawName: "KORPORASI" },
  { id: "KOMERSIAL", name: "KOMERSIAL", rawName: "KOMERSIAL" },
  { id: "UMKM", name: "UMKM", rawName: "UMKM" },
  { id: "KONSUMER", name: "KONSUMER", rawName: "KONSUMER" },
];

export const ALL_SEGMENTS_OPTION: SegmentOption = {
  id: "ALL_SEGMENTS",
  name: "ALL SEGMENTS (KONSOLIDASI)",
  rawName: "ALL_SEGMENTS",
};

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

function normalizeTrafficLightStatus(val: unknown): TrafficLightStatus {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (upper === "RED" || upper === "AMBER" || upper === "GREEN") {
    return upper;
  }
  return "GREEN";
}

function normalizeShariaFlag(val: unknown): ShariaConservatismFlag {
  const upper = String(val ?? "")
    .trim()
    .toUpperCase();
  if (
    upper === "OVER-CONSERVATIVE" ||
    upper === "UNDERSTATED_RISK" ||
    upper === "PROPORTIONAL"
  ) {
    return upper;
  }
  return "PROPORTIONAL";
}

function computeSummary(rows: BinomialBucketRow[]): BinomialSegmentSummary {
  const totalObligorN = rows.reduce((sum, r) => sum + r.totalObligorN, 0);
  const totalExpectedDefaultE = Number(
    rows.reduce((sum, r) => sum + r.expectedDefaultE, 0).toFixed(2)
  );
  const totalActualDefaultD = rows.reduce((sum, r) => sum + r.actualDefaultD, 0);
  const totalVarianceDMinusE = Number(
    (totalActualDefaultD - totalExpectedDefaultE).toFixed(2)
  );

  // BR-BIN-04: Weighted Average PD & ODR
  const weightedAvgPdPct =
    totalObligorN > 0
      ? Number(((totalExpectedDefaultE / totalObligorN) * 100).toFixed(4))
      : 0;
  const weightedOdrPct =
    totalObligorN > 0
      ? Number(((totalActualDefaultD / totalObligorN) * 100).toFixed(4))
      : 0;
  const varianceRateBps = Number(
    ((weightedOdrPct - weightedAvgPdPct) * 100).toFixed(2)
  );

  return {
    totalObligorN,
    totalExpectedDefaultE,
    totalActualDefaultD,
    totalVarianceDMinusE,
    weightedAvgPdPct,
    weightedOdrPct,
    varianceRateBps,
    statusCounts: {
      green: rows.filter((r) => r.trafficLightStatus === "GREEN").length,
      amber: rows.filter((r) => r.trafficLightStatus === "AMBER").length,
      red: rows.filter((r) => r.trafficLightStatus === "RED").length,
      overConservative: rows.filter(
        (r) => r.shariaConservatismFlag === "OVER-CONSERVATIVE"
      ).length,
    },
  };
}

function buildDiagnostics(
  rows: BinomialBucketRow[],
  segmenLabel: string,
  tanggalPosisiData: string
): BinomialDiagnosticNote[] {
  if (rows.length === 0) {
    return [
      {
        type: "INFO",
        bucket: "-",
        message: `Data uji binomial tidak tersedia untuk periode ${tanggalPosisiData} dan segmen ${segmenLabel}.`,
      },
    ];
  }

  const notes: BinomialDiagnosticNote[] = [];

  rows.forEach((row) => {
    if (row.trafficLightStatus === "RED") {
      notes.push({
        type: "PRIORITAS",
        bucket: row.ratingBucket,
        message: `${row.ratingBucket} mengalami underestimation signifikan (ODR ${row.observedDefaultRatePct.toFixed(2)}% vs PD ${row.avgPredictedPdPct.toFixed(2)}%, p=${row.pValueOneTailed.toFixed(4)}). Periksa migrasi sektor riil & threshold SICR kualitatif pada segmen ${segmenLabel}.`,
      });
    } else if (row.trafficLightStatus === "AMBER") {
      notes.push({
        type: "PERHATIAN",
        bucket: row.ratingBucket,
        message: `${row.ratingBucket} menunjukkan sinyal awal underestimation (Aktual ${row.actualDefaultD} vs Prediksi ${row.expectedDefaultE.toFixed(2)}, p=${row.pValueOneTailed.toFixed(4)}). Wajib dipantau pada siklus validasi berikutnya.`,
      });
    }

    if (row.shariaConservatismFlag === "OVER-CONSERVATIVE") {
      const lowerCount = Math.abs(Math.round(row.varianceDefaultCount));
      notes.push({
        type: "SYARIAH",
        bucket: row.ratingBucket,
        message: `${row.ratingBucket} lolos uji modal (GREEN), namun terdeteksi Over-Conservative (Two-Tail p=${row.pValueTwoTailed.toFixed(4)}, aktual ${lowerCount} debitur lebih rendah dari prediksi). Rekalibrasi disarankan agar tidak menahan porsi bagi hasil deposan berlebih.`,
      });
    }
  });

  if (notes.length === 0) {
    notes.push({
      type: "SEHAT",
      bucket: "ALL BUCKETS",
      message: `Seluruh rating bucket pada segmen ${segmenLabel} berstatus GREEN dan proporsional tanpa indikasi underestimation maupun over-conservatism syariah.`,
    });
  }

  return notes;
}

function resolveSelectedSegmentOption(
  segmenFilter: string | undefined,
  availableSegments: SegmentOption[]
): SegmentOption {
  const query = (segmenFilter || "").trim().toUpperCase();
  if (query) {
    const matched = availableSegments.find(
      (opt) =>
        opt.id.trim().toUpperCase() === query ||
        opt.name.trim().toUpperCase() === query ||
        opt.rawName.trim().toUpperCase() === query
    );
    if (matched) return matched;
  }

  return availableSegments[0] || ALL_SEGMENTS_OPTION;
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

interface SqlMatrixRow {
  rating_bucket?: unknown;
  total_obligor_n?: unknown;
  expected_default_e?: unknown;
  actual_default_d?: unknown;
  variance_default_count?: unknown;
  avg_predicted_pd_pct?: unknown;
  observed_default_rate_pct?: unknown;
  variance_rate_bps?: unknown;
  p_value_one_tailed?: unknown;
  p_value_two_tailed?: unknown;
  traffic_light_status?: unknown;
  sharia_conservatism_flag?: unknown;
  kesimpulan_uji?: unknown;
}

interface SqlSummaryRow {
  total_n?: unknown;
  total_e?: unknown;
  total_d?: unknown;
  total_variance_d_e?: unknown;
  weighted_avg_pd_pct?: unknown;
  weighted_odr_pct?: unknown;
  green_cnt?: unknown;
  amber_cnt?: unknown;
  red_cnt?: unknown;
  over_conservative_cnt?: unknown;
}

export async function getBinomialTrafficLightData(
  tanggalFilter?: string,
  segmenFilter?: string
): Promise<BinomialTrafficLightDashboardData> {
  let bankName = "PT MADANI INTELSYSDATA";
  let theme: DashboardTheme | null = null;
  let tanggalPosisiData = tanggalFilter || "";
  let dbSegments: SegmentOption[] = [];
  let rows: BinomialBucketRow[] = [];
  let summary: BinomialSegmentSummary | null = null;

  let availableSegments: SegmentOption[] = [
    ...DEFAULT_SEGMENT_OPTIONS,
    ALL_SEGMENTS_OPTION,
  ];
  let selectedOption: SegmentOption = availableSegments[0];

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

    // 3. Tanggal Validasi / Periode Data (ambil tanggal terbaru dari data; fallback hari ini)
    if (!tanggalPosisiData) {
      try {
        const qDate = await pool.query(
          `SELECT TO_CHAR(MAX(tgl_validasi), 'YYYY-MM-DD') AS maxdate FROM vw_dash_binomial_traffic_light`
        );
        if (
          qDate.rows &&
          qDate.rows.length > 0 &&
          (qDate.rows[0].MaxDate ?? qDate.rows[0].maxdate)
        ) {
          tanggalPosisiData = String(
            qDate.rows[0].MaxDate ?? qDate.rows[0].maxdate
          );
        }
      } catch (e) {
        console.warn(
          "Failed to fetch latest tgl_validasi from vw_dash_binomial_traffic_light",
          e
        );
      }
    }

    if (!tanggalPosisiData) {
      tanggalPosisiData = getTodayDateString();
    }

    // 4. Segmen Produk / Kode Komersial (segment kodeform='PD')
    try {
      const qSegment = await pool.query(`
        SELECT
          id AS sandi,
          name AS fullname,
          LTRIM(SUBSTRING(name, STRPOS(name, '-') + 1, LENGTH(name))) AS keterangan
        FROM segment
        WHERE kodeform = 'PD' AND id != 99
        ORDER BY id ASC
      `);

      dbSegments = (qSegment.rows || [])
        .map(
          (row: {
            Sandi?: unknown;
            FullName?: unknown;
            Keterangan?: unknown;
          }) => {
            const id = String(row.Sandi ?? "").trim();
            const name = String(row.Keterangan ?? row.Sandi ?? "").trim();
            const rawName = String(
              row.FullName ?? row.Keterangan ?? row.Sandi ?? ""
            ).trim();
            return { id, name, rawName };
          }
        )
        .filter((opt: SegmentOption) => opt.id !== "" && opt.name !== "");
    } catch (e) {
      console.warn("Failed to fetch segment table, using default segments", e);
    }

    availableSegments =
      dbSegments.length > 0
        ? [...dbSegments, ALL_SEGMENTS_OPTION]
        : [...DEFAULT_SEGMENT_OPTIONS, ALL_SEGMENTS_OPTION];

    selectedOption = resolveSelectedSegmentOption(
      segmenFilter,
      availableSegments
    );

    const isAllSegments = selectedOption.id === "ALL_SEGMENTS";

    // 5. Kueri A: Baris Granular Matriks & Series Grouped Bar Chart (E vs D)
    try {
      const reqA = pool.request().input("TargetDate", tanggalPosisiData);

      let queryA: string;
      if (isAllSegments) {
        queryA = `
          SELECT
              rating_bucket,
              SUM(total_obligor_n) AS total_obligor_n,
              CAST(SUM(expected_default_e) AS NUMERIC(18,2)) AS expected_default_e,
              SUM(actual_default_d) AS actual_default_d,
              CAST(SUM(actual_default_d) - SUM(expected_default_e) AS NUMERIC(18,2)) AS variance_default_count,
              CAST(CASE WHEN SUM(total_obligor_n) > 0 THEN (SUM(expected_default_e) / SUM(total_obligor_n)) * 100.0 ELSE 0 END AS NUMERIC(8,4)) AS avg_predicted_pd_pct,
              CAST(CASE WHEN SUM(total_obligor_n) > 0 THEN (CAST(SUM(actual_default_d) AS NUMERIC(18,6)) / SUM(total_obligor_n)) * 100.0 ELSE 0 END AS NUMERIC(8,4)) AS observed_default_rate_pct,
              CAST(
                CASE WHEN SUM(total_obligor_n) > 0
                  THEN (((CAST(SUM(actual_default_d) AS NUMERIC(18,6)) / SUM(total_obligor_n)) - (SUM(expected_default_e) / SUM(total_obligor_n))) * 10000.0)
                  ELSE 0 END
              AS NUMERIC(10,2)) AS variance_rate_bps,
              MIN(p_value_one_tailed) AS p_value_one_tailed,
              MIN(p_value_two_tailed) AS p_value_two_tailed,
              CASE
                  WHEN MAX(CASE WHEN traffic_light_status = 'RED' THEN 3 WHEN traffic_light_status = 'AMBER' THEN 2 ELSE 1 END) = 3 THEN 'RED'
                  WHEN MAX(CASE WHEN traffic_light_status = 'RED' THEN 3 WHEN traffic_light_status = 'AMBER' THEN 2 ELSE 1 END) = 2 THEN 'AMBER'
                  ELSE 'GREEN'
              END AS traffic_light_status,
              CASE
                  WHEN MAX(CASE WHEN traffic_light_status IN ('RED', 'AMBER') THEN 1 ELSE 0 END) = 1 THEN 'UNDERSTATED_RISK'
                  WHEN MAX(CASE WHEN sharia_conservatism_flag = 'OVER-CONSERVATIVE' THEN 1 ELSE 0 END) = 1 THEN 'OVER-CONSERVATIVE'
                  ELSE 'PROPORTIONAL'
              END AS sharia_conservatism_flag,
              MAX(kesimpulan_uji) AS kesimpulan_uji
          FROM vw_dash_binomial_traffic_light
          WHERE CAST(tgl_validasi AS DATE) = CAST(@TargetDate AS DATE)
          GROUP BY bucket_sort_order, rating_bucket
          ORDER BY bucket_sort_order ASC, rating_bucket ASC
        `;
      } else {
        reqA.input("Segmen", selectedOption.rawName);
        queryA = `
          SELECT
              rating_bucket,
              total_obligor_n,
              expected_default_e,
              actual_default_d,
              variance_default_count,
              avg_predicted_pd_pct,
              observed_default_rate_pct,
              variance_rate_bps,
              p_value_one_tailed,
              p_value_two_tailed,
              traffic_light_status,
              sharia_conservatism_flag,
              kesimpulan_uji
          FROM vw_dash_binomial_traffic_light
          WHERE CAST(tgl_validasi AS DATE) = CAST(@TargetDate AS DATE)
            AND segmen_produk = @Segmen
          ORDER BY bucket_sort_order ASC, rating_bucket ASC
        `;
      }

      const qA = await reqA.query(queryA);
      rows = (qA.rows || []).map((r: SqlMatrixRow, idx: number) => ({
        ratingBucket: String(r.rating_bucket ?? ""),
        bucketSortOrder: idx + 1,
        totalObligorN: Number(r.total_obligor_n ?? 0),
        expectedDefaultE: Number(r.expected_default_e ?? 0),
        actualDefaultD: Number(r.actual_default_d ?? 0),
        varianceDefaultCount: Number(r.variance_default_count ?? 0),
        avgPredictedPdPct: Number(r.avg_predicted_pd_pct ?? 0),
        observedDefaultRatePct: Number(r.observed_default_rate_pct ?? 0),
        varianceRateBps: Number(r.variance_rate_bps ?? 0),
        pValueOneTailed: Number(r.p_value_one_tailed ?? 0),
        pValueTwoTailed: Number(r.p_value_two_tailed ?? 0),
        trafficLightStatus: normalizeTrafficLightStatus(r.traffic_light_status),
        shariaConservatismFlag: normalizeShariaFlag(r.sharia_conservatism_flag),
        kesimpulanUji: String(r.kesimpulan_uji ?? ""),
      }));
    } catch (e) {
      console.warn(
        "Failed to query vw_dash_binomial_traffic_light (Kueri A)",
        e
      );
    }

    // 6. Kueri B: Baris Footer Total Segmen (Weighted Average PD & ODR - BR-BIN-04)
    try {
      const reqB = pool.request().input("TargetDate", tanggalPosisiData);

      let queryB: string;
      if (isAllSegments) {
        queryB = `
          SELECT
              SUM(total_obligor_n) AS total_n,
              CAST(SUM(expected_default_e) AS NUMERIC(18,2)) AS total_e,
              SUM(actual_default_d) AS total_d,
              CAST(SUM(actual_default_d) - SUM(expected_default_e) AS NUMERIC(18,2)) AS total_variance_d_e,
              CAST(CASE WHEN SUM(total_obligor_n) > 0 THEN (SUM(expected_default_e) / SUM(total_obligor_n)) * 100.0 ELSE 0 END AS NUMERIC(8,4)) AS weighted_avg_pd_pct,
              CAST(CASE WHEN SUM(total_obligor_n) > 0 THEN (CAST(SUM(actual_default_d) AS NUMERIC(18,6)) / SUM(total_obligor_n)) * 100.0 ELSE 0 END AS NUMERIC(8,4)) AS weighted_odr_pct,
              SUM(CASE WHEN traffic_light_status = 'GREEN' THEN 1 ELSE 0 END) AS green_cnt,
              SUM(CASE WHEN traffic_light_status = 'AMBER' THEN 1 ELSE 0 END) AS amber_cnt,
              SUM(CASE WHEN traffic_light_status = 'RED' THEN 1 ELSE 0 END) AS red_cnt,
              SUM(CASE WHEN sharia_conservatism_flag = 'OVER-CONSERVATIVE' THEN 1 ELSE 0 END) AS over_conservative_cnt
          FROM vw_dash_binomial_traffic_light
          WHERE CAST(tgl_validasi AS DATE) = CAST(@TargetDate AS DATE)
        `;
      } else {
        reqB.input("Segmen", selectedOption.rawName);
        queryB = `
          SELECT
              segmen_produk,
              SUM(total_obligor_n) AS total_n,
              CAST(SUM(expected_default_e) AS NUMERIC(18,2)) AS total_e,
              SUM(actual_default_d) AS total_d,
              CAST(SUM(actual_default_d) - SUM(expected_default_e) AS NUMERIC(18,2)) AS total_variance_d_e,
              CAST(CASE WHEN SUM(total_obligor_n) > 0 THEN (SUM(expected_default_e) / SUM(total_obligor_n)) * 100.0 ELSE 0 END AS NUMERIC(8,4)) AS weighted_avg_pd_pct,
              CAST(CASE WHEN SUM(total_obligor_n) > 0 THEN (CAST(SUM(actual_default_d) AS NUMERIC(18,6)) / SUM(total_obligor_n)) * 100.0 ELSE 0 END AS NUMERIC(8,4)) AS weighted_odr_pct,
              SUM(CASE WHEN traffic_light_status = 'GREEN' THEN 1 ELSE 0 END) AS green_cnt,
              SUM(CASE WHEN traffic_light_status = 'AMBER' THEN 1 ELSE 0 END) AS amber_cnt,
              SUM(CASE WHEN traffic_light_status = 'RED' THEN 1 ELSE 0 END) AS red_cnt,
              SUM(CASE WHEN sharia_conservatism_flag = 'OVER-CONSERVATIVE' THEN 1 ELSE 0 END) AS over_conservative_cnt
          FROM vw_dash_binomial_traffic_light
          WHERE CAST(tgl_validasi AS DATE) = CAST(@TargetDate AS DATE)
            AND segmen_produk = @Segmen
          GROUP BY segmen_produk
        `;
      }

      const qB = await reqB.query(queryB);
      if (
        qB.rows &&
        qB.rows.length > 0 &&
        qB.rows[0].total_n !== null &&
        qB.rows[0].total_n !== undefined
      ) {
        const b = qB.rows[0] as SqlSummaryRow;
        const weightedAvgPdPct = Number(b.weighted_avg_pd_pct ?? 0);
        const weightedOdrPct = Number(b.weighted_odr_pct ?? 0);
        summary = {
          totalObligorN: Number(b.total_n ?? 0),
          totalExpectedDefaultE: Number(b.total_e ?? 0),
          totalActualDefaultD: Number(b.total_d ?? 0),
          totalVarianceDMinusE: Number(b.total_variance_d_e ?? 0),
          weightedAvgPdPct,
          weightedOdrPct,
          varianceRateBps: Number(
            ((weightedOdrPct - weightedAvgPdPct) * 100).toFixed(2)
          ),
          statusCounts: {
            green: Number(b.green_cnt ?? 0),
            amber: Number(b.amber_cnt ?? 0),
            red: Number(b.red_cnt ?? 0),
            overConservative: Number(b.over_conservative_cnt ?? 0),
          },
        };
      }
    } catch (e) {
      console.warn(
        "Failed to query vw_dash_binomial_traffic_light (Kueri B)",
        e
      );
    }
  } catch (e) {
    console.warn("Database connection unavailable", e);
  }

  if (!tanggalPosisiData) {
    tanggalPosisiData = getTodayDateString();
  }

  const finalSummary = summary ?? computeSummary(rows);
  const diagnostics = buildDiagnostics(
    rows,
    selectedOption.name,
    tanggalPosisiData
  );
  const tanggalCohortAwal = subtractTwelveMonths(tanggalPosisiData);

  return {
    meta: {
      bankName,
      tanggalPosisiData,
      tanggalCohortAwal,
      segmenProduk: selectedOption.id,
      segmenLabel: selectedOption.name,
      availableSegments,
      tanggalCetak: formatIndonesianDate(tanggalPosisiData),
      isDefaultData: false,
    },
    summary: finalSummary,
    rows,
    diagnostics,
    theme,
  };
}

interface SqlCohortRow {
  tgl_validasi?: unknown;
  tgl_cohort_awal?: unknown;
  no_rekening?: unknown;
  segmen_produk?: unknown;
  rating_bucket?: unknown;
  predicted_pd_t12?: unknown;
  is_actual_default_t0?: unknown;
  default_trigger_reason?: unknown;
}

export async function getCohortDetailForExport(
  tanggalFilter?: string,
  segmenRawName?: string,
  ratingBucketFilter?: string
): Promise<CohortAuditAccountRow[]> {
  const tglValidasi = tanggalFilter || getTodayDateString();
  const isAllSegments =
    !segmenRawName || segmenRawName.trim().toUpperCase() === "ALL_SEGMENTS";

  try {
    const pool = await getPool();
    const request = pool.request().input("TargetDate", tglValidasi);

    let query = `
      SELECT
        TO_CHAR(tgl_validasi, 'YYYY-MM-DD') AS tgl_validasi,
        TO_CHAR(tgl_cohort_awal, 'YYYY-MM-DD') AS tgl_cohort_awal,
        no_rekening,
        segmen_produk,
        rating_bucket,
        predicted_pd_t12,
        is_actual_default_t0,
        default_trigger_reason
      FROM stg_pd_backtest_cohort
      WHERE CAST(tgl_validasi AS DATE) = CAST(@TargetDate AS DATE)
    `;

    if (!isAllSegments && segmenRawName) {
      request.input("Segmen", segmenRawName);
      query += ` AND segmen_produk = @Segmen`;
    }

    if (ratingBucketFilter && ratingBucketFilter !== "ALL") {
      request.input("Bucket", ratingBucketFilter);
      query += ` AND rating_bucket = @Bucket`;
    }

    query += ` ORDER BY rating_bucket ASC, no_rekening ASC`;

    const result = await request.query(query);
    return (result.rows || []).map((row: SqlCohortRow) => ({
      tglValidasi: String(row.tgl_validasi ?? tglValidasi),
      tglCohortAwal: String(
        row.tgl_cohort_awal ?? subtractTwelveMonths(tglValidasi)
      ),
      noRekening: String(row.no_rekening ?? ""),
      segmenProduk: String(row.segmen_produk ?? ""),
      ratingBucket: String(row.rating_bucket ?? ""),
      predictedPdT12: Number(row.predicted_pd_t12 ?? 0),
      isActualDefaultT0: Number(row.is_actual_default_t0 ?? 0) === 1 ? 1 : 0,
      defaultTriggerReason: String(row.default_trigger_reason ?? ""),
    }));
  } catch (e) {
    console.warn("Failed to query stg_pd_backtest_cohort for export", e);
    return [];
  }
}

export const getDefaultCohortDetailForExport = getCohortDetailForExport;
