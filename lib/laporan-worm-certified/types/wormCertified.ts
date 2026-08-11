export interface MetrikPortofolioMakroData {
  totalFasilitasPembiayaan: number;
  totalUltimateEad: number;
  totalCkpnFinal: number;
}

export interface ReportWormCertifiedData {
  meta?: {
    bankName?: string;
    tanggalCutOffEod?: string;
    tanggalSertifikasi?: string;
    tujuanPublikasi?: string;
    sistemGenerator?: string;
    wormHash?: string;
  };
  metrikData: MetrikPortofolioMakroData;
  aturanVerifikasi: string;
}
