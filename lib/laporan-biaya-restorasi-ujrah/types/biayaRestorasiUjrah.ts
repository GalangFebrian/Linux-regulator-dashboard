export interface RestorasiKelayakanData {
  statusKelayakan: string;
  jmlAset: number;
  estimasiMaterial: number;
  estimasiUjrah: number;
  totalPotonganNrv: number;
  isScrap?: boolean;
}

export interface RestorasiSampleAuditData {
  agunanId: string;
  jenisAset: string;
  kondisiFisik: string;
  baseNrvAgunan: number;
  estimasiBiayaMaterial: number;
  ujrahJasa: number;
  totalEstimasiBiaya: number;
  rasioPerbaikan: number;
  statusEvaluasi: string;
  tindakanEksekusi: string;
  finalDeduction: number;
}

export interface ReportBiayaRestorasiUjrahData {
  meta?: {
    bankName?: string;
    tanggalPosisiData?: string;
    tanggalCetak?: string;
    parameterThreshold?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  kelayakanData: RestorasiKelayakanData[];
  sampleAudit: RestorasiSampleAuditData;
}
