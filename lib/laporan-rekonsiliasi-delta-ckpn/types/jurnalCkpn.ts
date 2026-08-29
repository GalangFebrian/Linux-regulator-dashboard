export const MASTER_COA_SYARIAH: Record<string, { label: string, normalBalance: "D" | "C" }> = {
  "100.123.45.67": { label: "CKPN Murabahah", normalBalance: "C" },
  "100.123.45.68": { label: "CKPN Musyarakah", normalBalance: "C" },
  "100.123.45.69": { label: "CKPN Mudharabah", normalBalance: "C" },
  "100.123.45.70": { label: "CKPN Qardh", normalBalance: "C" },
  "100.123.45.71": { label: "CKPN Ijarah", normalBalance: "C" },
  "100.123.45.72": { label: "CKPN Istishna", normalBalance: "C" },
  
  "500.987.65.43": { label: "Beban CKPN Murabahah", normalBalance: "D" },
  "500.987.65.44": { label: "Beban CKPN Musyarakah", normalBalance: "D" },
  "500.987.65.45": { label: "Beban CKPN Mudharabah", normalBalance: "D" },
  "500.987.65.46": { label: "Beban CKPN Qardh", normalBalance: "D" },
  "500.987.65.47": { label: "Beban CKPN Ijarah", normalBalance: "D" },
  "500.987.65.48": { label: "Beban CKPN Istishna", normalBalance: "D" },
};

export interface JurnalCkpnItem {
  noFasilitas: string;
  cif: string;
  jenisAkad: string;
  stage?: string | number;
  valuta: string;
  eadNetto: number;
  targetEcl: number;
  saldoCkpn: number;
  delta: number;
  aksiAkuntansi: string;
  coaDebet: string;
  coaKredit: string;
  narasiJurnal: string;
}

export interface JurnalVoucherAgregatItem {
  no?: number;
  jenisAkad: string;
  aksiAkuntansi: string;
  totalDelta: number;
  coaDebet: string;
  coaKredit: string;
  narasiJurnal: string;
}

export interface DetailAuditTrailItem extends JurnalCkpnItem {}

export interface SubtotalAkadItem {
  jenisAkad: string;
  aksiAkuntansi: string;
  sumEadNetto: number;
  sumTargetEcl: number;
  sumSaldoCkpn: number;
  sumDelta: number;
  countFasilitas: number;
}

export interface ReportJurnalCkpnData {
  meta: {
    bankName: string;
    reportCode: string;
    reportTitle: string;
    snapshotDate: string;
    startDate?: string;
    endDate?: string;
    currency: string;
    checkerRole: string;
    makerRole: string;
    valutaList: { sandi: string, keterangan: string }[];
    akadList: string[];
    aksiList: string[];
  };
  summaryCards: {
    totalDeltaTopup: number;
    totalDeltaRilis: number;
    netDelta: number;
    totalFasilitas: number;
    topupCount: number;
    rilisCount: number;
  };
  ringkasanJurnal: JurnalVoucherAgregatItem[];
  detailAuditTrail: DetailAuditTrailItem[];
  subtotalsByAkad: SubtotalAkadItem[];
  totalBank: {
    eadNetto: number;
    targetEcl: number;
    saldoCkpn: number;
    delta: number;
  };
}

export interface ReportJurnalCkpnSyariahData extends ReportJurnalCkpnData {}
