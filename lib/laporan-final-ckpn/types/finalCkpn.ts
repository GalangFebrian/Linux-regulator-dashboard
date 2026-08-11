export interface CkpnStageData {
  stage: number;
  label: string;
  totalEad: number;
  rataRataBebanCkpn: number;
  persentaseBeban: number;
}

export interface KonsolidasiPortofolioData {
  totalUltimateEad: number;
  totalFasilitasDiproses: number;
  stages: CkpnStageData[];
  totalCkpnWajibBentuk: number;
}

export interface SampelAuditData {
  noRekening: string;
  sektorRiil: string;
  kolektibilitas: string;
  konfirmasiStaging: {
    stage: string;
    ultimateEad: number;
    pdRate: number;
    lgdRate: number;
  };
  ujiRekalkulasi: {
    formulaStr: string;
    hasilKalkulasi: number;
    variance: number;
  };
  penetapanAkhir: {
    statusTagging: string;
    keterangan: string;
    catatanOtoritas: string;
  };
}

export interface FinalCkpnItem {
  noRekening: string;
  jenisAkad: string;
  namaNasabah: string;
  hariTunggakan: number;
  osPokok: number;
  ckpnIndividual: number;
  adjustedNrv: number;
  finalCkpn: number;
  impactLabaRugi: number;
  tglLaporan: string;
}

export interface ReportFinalCkpnData {
  meta?: {
    bankName?: string;
    tanggalProses?: string;
    tanggalCetak?: string;
    statusDokumen?: string;
    validatorSistem?: string;
    wormSignature?: string;
    startDate?: string;
    endDate?: string;
  };
  konsolidasiData: KonsolidasiPortofolioData;
  sampelAudit: SampelAuditData | null;
  data?: FinalCkpnItem[];
}
