export interface OtomasiTriggerData {
  jenisAkad: string;
  jumlahTiketBaru: number;
  statusPenugasan: string;
  targetSla: string;
}

export interface ReportOtomasiTriggerData {
  meta?: {
    bankName?: string;
    tanggalPosisiData?: string;
    tanggalCetak?: string;
    mekanismeTrigger?: string;
    totalRekeningNpf?: number;
    totalTiketOts?: number;
    batasWaktuSla?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  data: OtomasiTriggerData[];
}
