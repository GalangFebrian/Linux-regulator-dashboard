export interface Stage2DiagnostikData {
  totalFasilitasDialokasikan: number;
  statusParameterPengali: string;
  distribusiKualitasKredit: {
    sicrUnderperforming: {
      totalFasilitas: number;
      perlakuanPd: string;
      rataRataAssignedPd: number;
      rataRataAssignedPdString: string;
    };
    creditImpairedDefault: {
      totalFasilitas: number;
      perlakuanPd: string;
      rataRataAssignedPd: number;
      rataRataAssignedPdString: string;
    };
  };
  hasilUjiAsersi: {
    fasilitasMacetPdKurang100: number;
  };
}

export interface Stage2SampelAuditData {
  sampel1: {
    noRekening: string;
    sektorRiil: string;
    hariTunggakan: string;
    keputusanSubStage: string;
    assignedPdRate: string;
  };
  sampel2: {
    noRekening: string;
    sektorRiil: string;
    hariTunggakan: string;
    keputusanSubStage: string;
    assignedPdRate: string;
  };
  catatanEksekutif: string;
}

export interface ReportStage2KombinasiData {
  meta?: {
    bankName?: string;
    tanggalProses?: string;
    tanggalCetak?: string;
    arsitekturModel?: string;
    validatorSistem?: string;
    wormSignature?: string;
    rawPeriodeStart?: string;
    periodeStart?: string;
    rawPeriodeEnd?: string;
    periodeEnd?: string;
    rawTanggalCetak?: string;
  };
  diagnostikData: Stage2DiagnostikData;
  sampelAudit: Stage2SampelAuditData;
}
