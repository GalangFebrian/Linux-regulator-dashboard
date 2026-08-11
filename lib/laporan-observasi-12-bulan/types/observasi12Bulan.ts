export interface PopulasiObservasiData {
  totalRekeningAwal: number;
  totalExcluded: number;
  rincianExcluded: {
    pelunasanDipercepat: number;
    pembatalanFasilitas: number;
  };
  totalValidBacktesting: number;
}

export interface RealisasiGagalBayarData {
  totalNonDefault: number;
  persentaseNonDefault: number;
  totalDefault: number;
  persentaseDefault: number;
  rincianAlasanDefault: {
    hitDpd90: number;
    turunKolektibilitas: number;
  };
}

export interface ReportObservasi12BulanData {
  meta?: {
    bankName?: string;
    tanggalCetak?: string;
    rawTanggalCetak?: string;
    rawSnapshotDate?: string;
    tanggalSnapshot?: string;
    batasAkhirObservasi?: string;
    segmenPortofolio?: string;
    wormSignature?: string;
    modulSistem?: string;
  };
  populasiData: PopulasiObservasiData;
  realisasiData: RealisasiGagalBayarData;
  pernyataanKepatuhan: string;
}
