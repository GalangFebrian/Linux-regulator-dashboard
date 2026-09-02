export interface LgdFloorValidationItem {
  noCif: string;
  noFasilitas: string;
  segmen: string;
  akad: string;
  stage?: string;
  eadNetto: number;
  nrv: number;
  lgdMentah: number;
  lgdRaw: number;
  floorLimit: number;
  lgdFinal: number;
  persenLgdFinal: number;
  statusValidasi: string;
}

export interface ReportLgdFloorValidationData {
  meta: {
    reportTitle: string;
    snapshotDate: string;
    startDate?: string;
    endDate?: string;
    akadList: string[];
    bankName: string;
    akad?: string;
    searchQuery?: string;
    statusValidasi?: string;
  };
  data: LgdFloorValidationItem[];
}
