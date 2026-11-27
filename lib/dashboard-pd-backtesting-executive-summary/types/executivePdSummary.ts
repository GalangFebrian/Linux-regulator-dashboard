export type DfMode = "OUT_OF_SAMPLE" | "IN_SAMPLE";

export type HlGlobalStatus = "PASSED" | "FAILED" | "INSUFFICIENT_DATA";

export type BannerSeverity = "CRITICAL" | "WARNING" | "MONITOR" | "HEALTHY";

export type FairnessStatus =
  | "SEIMBANG (ADIL)"
  | "OVER-CONSERVATIVE"
  | "UNDERSTATED (RISIKO MODAL)";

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

export interface ExecutivePdSummaryData {
  meta: {
    bankName: string;
    tanggalPosisiData: string;
    tanggalCohortAwal: string;
    dfMode: DfMode;
    generatedAt: string;
    tanggalCetak: string;
    hasData: boolean;
    isDefaultData: boolean;
  };
  kpiGlobalCalibration: {
    hosmerLemeshowStatus: HlGlobalStatus;
    hosmerLemeshowPValue: number | null;
    hosmerLemeshowChi2: number | null;
    degreesOfFreedom: number;
    alphaThreshold: number;
    binomialTrafficLight: {
      totalBuckets: number;
      green: number;
      amber: number;
      red: number;
    };
  };
  cohort12mSummary: {
    totalPerformingStage1T12: number;
    totalExpectedDefaultE: number;
    totalActualDefaultD: number;
    avgPredictedPdPct: number;
    observedDefaultRatePct: number;
    varianceDMinusE: number;
    predToActualRatio: number;
  };
  shariaGovernance: {
    realSectorProbabilityOnly: boolean;
    realSectorNote: string;
    readOnlyZeroGlImpact: boolean;
    glImpactNote: string;
    profitSharingFairnessStatus: FairnessStatus;
    fairnessNote: string;
  };
  actionRecommendationBanner: {
    severity: BannerSeverity;
    redBuckets: string | null;
    message: string;
    actionHint: string;
  };
  theme: DashboardTheme | null;
}
