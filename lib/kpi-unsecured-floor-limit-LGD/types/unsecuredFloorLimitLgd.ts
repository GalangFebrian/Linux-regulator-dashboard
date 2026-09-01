export interface ReportUnsecuredFloorLgdItem {
  segmen: string;
  totalEadMacet: number;
  unsecuredEad: number;
  rawLgd: number; // Stored as decimal, e.g., 0.30 for 30%
  unsecuredFloor: number;
  finalUnsecuredLgd: number;
  status: string;
}

export interface ReportUnsecuredFloorLgdData {
  meta: {
    bankName: string;
    tanggalProses: string;
    tanggalPosisiData?: string;
    tanggalCetak: string;
    periodeEkstraksi: string;
    scope: string;
  };
  data: ReportUnsecuredFloorLgdItem[];
}
