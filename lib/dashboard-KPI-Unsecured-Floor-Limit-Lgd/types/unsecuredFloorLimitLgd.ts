export interface ReportUnsecuredFloorLgdMeta {
  bankName: string;
  tanggalProses: string;
  tanggalPosisiData: string;
  tanggalCetak: string;
  periodeEkstraksi: string;
  scope: string;
}

export interface ReportUnsecuredFloorLgdItem {
  segmen: string;
  totalEadMacet: number;
  unsecuredEad: number;
  rawLgd: number;
  unsecuredFloor: number;
  finalUnsecuredLgd: number;
  status: string;
}

export interface DashboardUnsecuredFloorLgdData {
  meta: ReportUnsecuredFloorLgdMeta;
  data: ReportUnsecuredFloorLgdItem[];
  theme?: any;
}
