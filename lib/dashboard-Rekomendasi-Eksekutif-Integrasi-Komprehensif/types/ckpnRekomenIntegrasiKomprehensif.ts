export interface KpiSummary {
  totalCkpn: number;
  totalUltimateEad: number;
  expectedLossCoverageRatio: number;
  averagePd: number;
  projectedAvgLgd: number;
  sicrContagionImpact: number;
}

export interface RiskQuadrantData {
  cif: string;
  namaNasabah: string;
  pd: number;
  lgd: number;
  ultimateEad: number;
  riskQuadrant: string;
}

export interface StageContribution {
  stage: string;
  ckpn: number;
  percentage: number;
}

export interface AkadContribution {
  akad: string;
  ckpn: number;
}

export interface CifDetail {
  cif: string;
  namaNasabah: string;
  ultimateEad: number;
  pd: number;
  lgd: number;
  ckpn: number;
  alasanPindahS2: string;
}

export interface DashboardCKPNRekomenIntegrasiKomprehensifData {
  meta: {
    namaBank?: string;
    posisiData?: string;
    listSegmen?: { id: string, name: string }[];
    listAkad?: { id: string, name: string }[];
    periode: string;
    segmen: string;
    cabang: string;
    jenisAkad: string;
  };
  summary: KpiSummary;
  scatterData: RiskQuadrantData[];
  stageData: StageContribution[];
  akadData: AkadContribution[];
  cifDetails: CifDetail[];
  theme?: any;
}
