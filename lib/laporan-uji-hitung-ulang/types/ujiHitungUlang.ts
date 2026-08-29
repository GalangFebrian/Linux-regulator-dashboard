export interface EkstraksiSampelAuditData {
  totalSampelDitarik: number;
  totalUltimateEad: number;
  totalSystemCkpn: number;
  totalHitungUlang: number;
  selisihKeseluruhan: number;
}

export interface RincianSampelAuditData {
  sampelId: string;
  noRekening: string;
  sektorRiil: string;
  infoAgunanLgd: string;
  parameterInput: {
    psakStage: string;
    kategoriSubStage?: string;
    ultimateEadAmount: number;
    assignedPdRate: string;
    assignedLgdRate: string;
  };
  ujiRekalkulasi: {
    formula: string;
    recalculatedCkpn: number;
    systemRecordedCkpn: number;
    variance: number;
    status: string;
  };
}

export interface ReportUjiHitungUlangData {
  meta?: {
    bankName?: string;
    tanggalPenarikanData?: string;
    penggunaEkstraksi?: string;
    metodePengujian?: string;
    toleransiSelisih?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  ekstraksiData: EkstraksiSampelAuditData;
  rincianSampelList: RincianSampelAuditData[];
  pernyataanAsersi: string;
}
