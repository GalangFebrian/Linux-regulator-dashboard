export interface LgdFloorDashboardItem {
  noCif: string;
  noFasilitas: string;
  segmen: string;
  akad?: string;
  stage?: string;
  ead: number;
  nrv: number;
  lgdMentah: number;
  lgdFinal: number;
  floorLimit?: number;
  persenLgdFinal: number;
  tanggalLaporan?: string;
  status: string;
}

export interface LgdFloorAkadOption {
  sandi: string;
  keterangan: string;
}

export interface LgdFloorDashboardFilters {
  tanggal?: string;
  segmen?: string;
  akad?: string;
  status?: string;
  search?: string;
}

export interface ReportLgdFloorDashboardData {
  items: LgdFloorDashboardItem[];
  bankName: string;
  snapshotDate: string;
  segments: string[];
  akadList?: LgdFloorAkadOption[];
  filters?: {
    tanggal: string;
    segmen: string;
    akad: string;
    status: string;
    search: string;
  };
  theme?: any;
}
