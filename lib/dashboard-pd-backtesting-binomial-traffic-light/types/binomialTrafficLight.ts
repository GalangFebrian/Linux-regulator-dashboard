export type TrafficLightStatus = "GREEN" | "AMBER" | "RED";

export type ShariaConservatismFlag =
  | "PROPORTIONAL"
  | "UNDERSTATED_RISK"
  | "OVER-CONSERVATIVE";

export interface DashboardTheme {
  id?: number;
  theme_name?: string;
  is_active?: boolean;
  color_bg_header?: string;
  color_text_primary?: string;
  color_text_muted?: string;
  color_bg_box?: string;
  color_border?: string;
  color_accent?: string;
  updated_at?: string;
  color_btn_dwnld?: string;
  color_btn_fltr_reprt?: string;
}

export interface BinomialBucketRow {
  ratingBucket: string;
  bucketSortOrder: number;
  totalObligorN: number;
  expectedDefaultE: number;
  actualDefaultD: number;
  varianceDefaultCount: number;
  avgPredictedPdPct: number;
  observedDefaultRatePct: number;
  varianceRateBps: number;
  pValueOneTailed: number;
  pValueTwoTailed: number;
  trafficLightStatus: TrafficLightStatus;
  shariaConservatismFlag: ShariaConservatismFlag;
  kesimpulanUji: string;
}

export interface BinomialSegmentSummary {
  totalObligorN: number;
  totalExpectedDefaultE: number;
  totalActualDefaultD: number;
  totalVarianceDMinusE: number;
  weightedAvgPdPct: number;
  weightedOdrPct: number;
  varianceRateBps: number;
  statusCounts: {
    green: number;
    amber: number;
    red: number;
    overConservative: number;
  };
}

export interface CohortAuditAccountRow {
  tglValidasi: string;
  tglCohortAwal: string;
  noRekening: string;
  segmenProduk: string;
  ratingBucket: string;
  predictedPdT12: number;
  isActualDefaultT0: 0 | 1;
  defaultTriggerReason: string;
}

export interface BinomialDiagnosticNote {
  type: "PRIORITAS" | "PERHATIAN" | "SYARIAH" | "SEHAT" | "INFO";
  bucket: string;
  message: string;
}

export interface SegmentOption {
  id: string;
  name: string;
  rawName: string;
}

export interface BinomialTrafficLightDashboardData {
  meta: {
    bankName: string;
    tanggalPosisiData: string;
    tanggalCohortAwal: string;
    segmenProduk: string;
    segmenLabel: string;
    availableSegments: SegmentOption[];
    tanggalCetak: string;
    isDefaultData: boolean;
  };
  summary: BinomialSegmentSummary;
  rows: BinomialBucketRow[];
  diagnostics: BinomialDiagnosticNote[];
  theme: DashboardTheme | null;
}
