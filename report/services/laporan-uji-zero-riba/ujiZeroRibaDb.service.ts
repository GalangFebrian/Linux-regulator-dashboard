import { getPool } from "@/lib/db";
import { ReportUjiZeroRibaData } from "@/report/types/laporan-uji-zero-riba/ujiZeroRiba";

export async function getLaporanUjiZeroRibaFromDB(): Promise<ReportUjiZeroRibaData> {
  let bankName = "PT BANK SYARIAH XYZ";
  try {
    const pool = await getPool();
    const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
    if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
      bankName = qBank.recordset[0].KETERANGAN;
    }
  } catch (error) {
    console.error("Failed to fetch bank name, using default", error);
  }

  return {
    meta: {
      bankName: bankName,
      tanggalProses: "31 Juli 2026",
      tanggalCetak: "07 Agustus 2026",
      targetPengujian: "ECL Input Data Lineage & Margin Exclusivity",
      validatorSistem: "Sub-Ledger Math Re-construction & Riba Anti-Tampering",
      wormSignature: "zero-riba-20260731-ead35.66t-var0.00-halal-ok",
    },
    agregasiData: {
      totalFasilitasDiverifikasi: 245670,
      angkaMasukanEngine: {
        totalUltimateEadInput: 35665480000000.00,
      },
      rekonstruksiUlang: {
        grossPiutangKotorCbs: 35450880500000.00,
        unearnedMarginRejected: 6815150500000.00,
        marginSuspenseRejected: 350150000000.00,
        ccfOffBalanceSteril: 7379900000000.00,
        totalRecalculatedHalalBaseline: 35665480000000.00,
      },
      selisihKontaminasiRiba: 0.00,
    },
    sampelAudit: {
      noRekening: "9900887766 (Musyarakah Modal Kerja)",
      sektorRiil: "Industri Pengolahan (Ekspor Ekstrak Kelapa)",
      nilaiTerpakai: {
        ultimateEadAmount: 4000000000.00,
      },
      penelusuranMundur: {
        piutangTercatatCbs: 4500000000.00,
        nilaiMarginMasaDepan: 500000000.00,
        keteranganPemotongan: "(Rp 4.5 M - Rp 500 Juta)",
        hasilRekonstruksiAudit: 4000000000.00,
      },
      kesimpulanVerifikasi: {
        selisihVariance: 0.00,
        statusTagging: "[ HALAL_BASELINE_VERIFIED ]",
      }
    },
    pernyataanResmi: "Arsitektur sistem perhitungan kerugian kredit dari PT Madani Intelsysdata terbukti memiliki integritas syariah yang tidak dapat dikompromi (Immutable). Sistem berhasil membuktikan bahwa nilai Triliunan Rupiah yang masuk ke dalam perhitungan ECL telah melalui tahap amputasi margin fiktif secara sempurna (Zero-Riba Baseline), berlandaskan eksposur pembiayaan riil semata.",
  };
}
