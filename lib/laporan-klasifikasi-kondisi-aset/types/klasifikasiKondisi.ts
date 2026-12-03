export interface KlasifikasiKondisiData {
  gradeKondisi: string;
  jumlahAset: number;
  nilaiAwal: number;
  penurunanFisik: number;
  adjustedNrv: number;
}

export interface SampelPengujianAset {
  agunanId: string;
  noRekening: string;
  jenisAgunan: string;
  jenisAkad: string;
  kondisiFisik: string;
  haircutRate: number;
  nilaiAwal: number;
  nominalHaircut: number;
  nominalBiaya: number;
  nominalVintage: number;
  totalPenurunanFisik: number;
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
  sampelAudit?: SampelPengujianAset | null;
}
