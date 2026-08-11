export interface KlasifikasiKondisiData {
  gradeKondisi: string;
  jumlahAset: number;
  nilaiAwal: number;
  penurunanFisik: number;
  adjustedNrv: number;
}

export interface ReportKlasifikasiKondisiData {
  meta?: {
    bankName?: string;
    tanggalPosisiData?: string;
    tanggalCetak?: string;
    dasarPemotongan?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  data: KlasifikasiKondisiData[];
}
