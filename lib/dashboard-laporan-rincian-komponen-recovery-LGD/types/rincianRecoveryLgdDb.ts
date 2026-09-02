export interface LgdRecoveryDashboardMeta {
  periodeEkstraksi: string;
  scope: string;
  bankName: string;
  tanggalPosisiData?: string;
}

export interface LgdRecoveryDashboardSummary {
  totalStage2Ead: number;
  averageRecoveryRate: number; // e.g. 71.87
  totalDirectCosts: number;
}

export interface LgdWaterfallChartData {
  name: string;
  base: number; // The transparent bottom part
  value: number; // The colored part
  fill: string; // The color of the bar
  isTotal?: boolean;
}

export interface LgdDonutChartData {
  name: string;
  value: number;
  percentage: string;
}

export interface LgdRecoveryDashboardTableItem {
  noFasilitas: string;
  akad: string;
  eadMacet: number;
  cashRecovery: number;
  netAgunan: number;
  totalNetRecovery: number;
}

export interface LgdRecoveryDashboardData {
  meta: LgdRecoveryDashboardMeta;
  summary: LgdRecoveryDashboardSummary;
  waterfallData: LgdWaterfallChartData[];
  donutData: LgdDonutChartData[];
  tableData: LgdRecoveryDashboardTableItem[];
  theme?: any;
}
