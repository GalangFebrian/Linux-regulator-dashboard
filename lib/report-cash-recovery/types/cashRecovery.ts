export interface ReportCashRecoveryItem {
  no_referensi: number;
  tanggal_laporan: string;
  branch_code: string;
  nomor_rekening: string;
  cif: string;
  jenis_akad: string;
  kode_produkkredit: string;
  keterangan_product: string;
  kode_segment: string;
  keterangan_segment: string;
  kode_valuta: string;
  tanggal_macet: string;
  tanggal_cutoff: string;
  tanggal_evaluasiakhir: string;
  persentase_sukubunga: number;
  status_default: string;
  start_defaultbalance: number;
  evaluation_datebalance: number;
  cash_paymentrecovery: number;
  baselgd: number;
  method: string;
  parameter_1: string;
  parameter_2: string;
  tanggal_data: string;
  assetdamage: string;
  bulan_pasca_default: number;
  persenprorate: number;
  effective_profit_rate: number;
}

export type CashRecoveryPeriode = "current" | "history";

export interface ReportCashRecoveryFilterOption {
  sandi: string;
  keterangan: string;
}

export interface ReportCashRecoveryData {
  meta: {
    bankName: string;
    periode: CashRecoveryPeriode;
    tanggalLaporan: string;
    tanggalCetak: string;
    filterOptions: {
      jenisAkad: ReportCashRecoveryFilterOption[];
      tanggalLaporanCurrent: string[];
      tanggalLaporanHistory: string[];
    };
  };
  data: ReportCashRecoveryItem[];
}
