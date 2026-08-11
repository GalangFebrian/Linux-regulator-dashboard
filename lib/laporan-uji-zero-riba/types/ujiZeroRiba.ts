export interface AgregasiUjiKemurnianData {
  totalFasilitasDiverifikasi: number;
  angkaMasukanEngine: {
    totalUltimateEadInput: number;
  };
  rekonstruksiUlang: {
    grossPiutangKotorCbs: number;
    unearnedMarginRejected: number;
    marginSuspenseRejected: number;
    ccfOffBalanceSteril: number;
    totalRecalculatedHalalBaseline: number;
  };
  selisihKontaminasiRiba: number;
  statusVariance?: string;
}

export interface SampelAuditZeroRibaData {
  noRekening: string;
  sektorRiil: string;
  nilaiTerpakai: {
    ultimateEadAmount: number;
  };
  penelusuranMundur: {
    piutangTercatatCbs: number;
    nilaiMarginMasaDepan: number;
    keteranganPemotongan: string;
    hasilRekonstruksiAudit: number;
  };
  kesimpulanVerifikasi: {
    selisihVariance: number;
    statusTagging: string;
  };
}

export interface ReportUjiZeroRibaData {
  meta?: {
    bankName?: string;
    tanggalProses?: string;
    tanggalProsesEnd?: string;
    tanggalCetak?: string;
    targetPengujian?: string;
    validatorSistem?: string;
    wormSignature?: string;
  };
  agregasiData: AgregasiUjiKemurnianData;
  sampelAudit: SampelAuditZeroRibaData;
  pernyataanResmi: string;
}
