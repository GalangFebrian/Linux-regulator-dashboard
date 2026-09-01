export interface ReportRincianRecoveryLgdItem {
  noFasilitas: string;
  akad: string;
  eadMacet: number;
  cashRecovery: number;
  collateral: number;
  haircut: number; // Stored as percentage, e.g., 0.1 for 10%
  directCost: number;
  netAgunan: number;
  totalNetRecovery: number;
}

export interface ReportRincianRecoveryLgdFilterOption {
  sandi: string;
  keterangan: string;
}

export interface ReportRincianRecoveryLgdData {
  meta: {
    bankName: string;
    tanggalProses: string;
    tanggalCetak: string;
    periodeEkstraksi: string;
    tanggalPosisiData?: string;
    scope: string;
    filterOptions?: {
      akad: ReportRincianRecoveryLgdFilterOption[];
    };
  };
  data: ReportRincianRecoveryLgdItem[];
}
