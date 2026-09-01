export interface ReportCkpnItem {
  Nomor_Kontrak: string;
  CIF: string;
  Nama_Debitur: string;
  Kode_Cabang: string;
  Segment: string;
  DPD: number | string;
  Bucket: number | string;
  Stage: string;
  Jenis_Valuta: string;
  Plafond: number;
  Outstanding: number;
  Nilai_DalamMata_UangAsal: number;
  Nilai_Agunan: number;
  EIR: number;
  Status: string;
  ECL_Individual: number;
  CKPN_Normal_Pokok: number;
  CKPN_WORST_Pokok: number;
  CKPN_BEST_Pokok: number;
  CKPN_Normal_Bunga: number;
  CKPN_WORST_Bunga: number;
  CKPN_BEST_Bunga: number;
  ECL_Final: number;
  ECL_Original: number;
  ECL_FinalSystem: number;
  Approve: string;
  Flag_StatusData: string;
  Periode_Laporan: string;
}

export interface ReportCkpnFilterOption {
  sandi: string;
  keterangan: string;
}

export interface ReportCkpnData {
  meta: {
    bankName: string;
    tanggalProses: string;
    tanggalCetak: string;
    startDate?: string;
    endDate?: string;
    filterOptions: {
      periodeLaporan: ReportCkpnFilterOption[];
      segment: ReportCkpnFilterOption[];
      bucket: ReportCkpnFilterOption[];
      metodeCkpn: ReportCkpnFilterOption[];
      jenisAkad: ReportCkpnFilterOption[];
    };
  };
  data: ReportCkpnItem[];
}
