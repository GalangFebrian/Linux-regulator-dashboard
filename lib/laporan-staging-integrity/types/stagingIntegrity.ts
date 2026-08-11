export interface AgregasiKepatuhanData {
  totalPortofolio: number;
  totalStage1: number;
  totalSicr: number;
  hasilUjiKebocoran: {
    dpdLebih30: number;
    statusRestrukturisasi: number;
    statusWatchlist: number;
  };
  keputusanSistem: string;
}

export interface SampelAuditData {
  noRekening: string;
  sektorRiil: string;
  konfirmasiTrigger: {
    hariTunggakanDpd: number;
    kolektibilitasOjk: string;
    statusRestrukturisasi: boolean;
    statusWatchlistInternal: boolean;
  };
  eksekusiRuleEngine: {
    deteksiSicr: string;
    alokasiPsakStage: string;
    assignmentParameterPd: string;
  };
  ketetapanPembentukanCkpn: string;
  catatanAuditor: string;
}

export interface ReportStagingIntegrityData {
  meta?: {
    bankName?: string;
    tanggalProses?: string;
    tanggalCetak?: string;
    targetPengujian?: string;
    validatorSistem?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  agregasiData: AgregasiKepatuhanData;
  sampelAudit: SampelAuditData;
}
