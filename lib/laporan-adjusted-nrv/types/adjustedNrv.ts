export interface AgregasiErosiData {
  totalAgunanDiinspeksi: number;
  totalBaseNrv: number;
  totalErosiFisik: number;
  finalAdjustedNrv: number;
  persentaseDepresiasi: number;
}

export interface ZeroFloorSampleData {
  agunanId: string;
  jenisAset: string;
  statusSyariah: string;
  baseNrv: number;
  estimasiBiaya: number;
  keteranganEksekusi: string;
  erosiNilaiDiakui: number;
  finalAdjustedNrv: number;
  statusValidasi: string;
}

export interface ReportAdjustedNrvData {
  meta?: {
    bankName?: string;
    tanggalPosisiData?: string;
    tanggalCetak?: string;
    validasiSistem?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  agregasiData: AgregasiErosiData;
  sampleAudit: ZeroFloorSampleData;
}
