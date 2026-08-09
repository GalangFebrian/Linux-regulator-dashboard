export interface KepatuhanSyariahData {
  statusKepatuhan: string;
  kategoriPelanggaran: string;
  jumlahAset: number;
  inputNrv: number;
  penaltiSyariah: number;
  cleansedNrv: number;
  tanggalLaporan?: string;
}

export interface ReportKepatuhanSyariahData {
  meta?: {
    bankName?: string;
    tanggalPosisiData?: string;
    tanggalCetak?: string;
    distribusi?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  data: KepatuhanSyariahData[];
}
