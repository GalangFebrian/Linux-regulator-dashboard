export interface MevMacroAuditData {
  totalSektorDievaluasi: number;
  hasilPemindaian: {
    indikatorHalal: number;
    indikatorRiba: number;
  };
  ketentuanDiscounting: {
    penggunaanBiRate: string;
    penggunaanEpr: string;
  };
}

export interface MevSampelAuditData {
  sampelId: number;
  sektorIndustri: string;
  portofolio: string;
  lokasi: string;
  indikatorMev: string;
  proyeksi12Bulan: string;
  mevScalarPd: string;
  statusValidasi: string;
}

export interface ReportUjiMevSyariahData {
  meta?: {
    bankName?: string;
    startDate?: string;
    endDate?: string;
    tanggalCetak?: string;
    targetPengujian?: string;
    validatorSistem?: string;
    wormSignature?: string;
  };
  macroAuditData: MevMacroAuditData;
  sampelAuditList: MevSampelAuditData[];
  catatanDps: string;
}
