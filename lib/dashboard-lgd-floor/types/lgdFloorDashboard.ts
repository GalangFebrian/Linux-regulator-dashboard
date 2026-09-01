export interface LgdFloorDashboardItem {
  noCif: string;
  noFasilitas: string;
  segmen: string;
  akad?: string;
  ead: number;
  nrv: number;
  lgdMentah: number;
  lgdFinal: number;
  persenLgdFinal: number;
  status: string;
}

export interface ReportLgdFloorDashboardData {
  items: LgdFloorDashboardItem[];
  bankName: string;
  snapshotDate: string;
  segments: string[];
  theme?: any;
}
