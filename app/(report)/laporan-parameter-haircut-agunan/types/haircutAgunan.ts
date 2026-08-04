export interface HaircutAgunanItem {
  segmen: string;
  jenisAgunan: string;
  fsvDisc: number;
  penalty: number;
  liqCost: number;
  timeToSale: string;
  statusOtorisasi: string;
}

export interface ReportHaircutAgunanData {
  meta: {
    bankName: string;
    reportTitle: string;
    snapshotDate: string;
    segmenList: string[];
    agunanList: string[];
  };
  data: HaircutAgunanItem[];
}
