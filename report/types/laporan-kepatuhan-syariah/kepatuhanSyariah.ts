export interface KepatuhanSyariahData {
  statusKepatuhan: string;
  kategoriPelanggaran: string;
  jumlahAset: number;
  inputNrv: number;
  penaltiSyariah: number;
  cleansedNrv: number;
}

export interface ReportKepatuhanSyariahData {
  meta?: {
    bankName?: string;
    tanggalPosisiData?: string;
    tanggalCetak?: string;
    distribusi?: string;
    wormSignature?: string;
  };
  data: KepatuhanSyariahData[];
}
