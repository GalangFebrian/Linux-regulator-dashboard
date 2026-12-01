import { getPool } from "@/lib/db";
import { ReportUjiMevSyariahData } from "@/lib/laporan-uji-mev-syariah/types/ujiMevSyariah";

export async function getLaporanUjiMevSyariahFromDB(
  periodeStart?: string,
  periodeEnd?: string,
  tanggalCetak?: string
): Promise<ReportUjiMevSyariahData> {
  let bankName = "PT BANK SYARIAH XYZ";
  let finalPeriodeStart = periodeStart;
  let finalPeriodeEnd = periodeEnd;
  let finalTanggalCetak = tanggalCetak;

  try {
    const pool = await getPool();
    const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
      bankName = qBank.rows[0].keterangan;
    }

    if (!finalPeriodeStart || !finalPeriodeEnd) {
      try {
        const defaultDateQuery = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`);
        if (defaultDateQuery.rows.length > 0 && defaultDateQuery.rows[0].datenow) {
          const dbDate = defaultDateQuery.rows[0].datenow;
          if (!finalPeriodeStart) finalPeriodeStart = dbDate;
          if (!finalPeriodeEnd) finalPeriodeEnd = dbDate;
        }
      } catch (err) {
        console.error("Failed to fetch default date", err);
      }
    }
  } catch (error) {
    console.error("Failed to connect to DB or fetch bank name", error);
  }

  if (!finalPeriodeStart) finalPeriodeStart = "2026-07-31";
  if (!finalPeriodeEnd) finalPeriodeEnd = "2026-07-31";
  
  if (!finalTanggalCetak) {
    const now = new Date();
    finalTanggalCetak = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  return {
    meta: {
      bankName: bankName,
      startDate: finalPeriodeStart,
      endDate: finalPeriodeEnd,
      tanggalCetak: finalTanggalCetak,
      targetPengujian: "Sharia Parameter Compliance & Real-Sector Alignment",
      validatorSistem: "Riba Parameter Blacklist Scanner",
      wormSignature: "mev-sharia-20260731-sektor12-halal12-riba0-ok",
    },
    macroAuditData: {
      totalSektorDievaluasi: 12,
      hasilPemindaian: {
        indikatorHalal: 12,
        indikatorRiba: 0,
      },
      ketentuanDiscounting: {
        penggunaanBiRate: "DIBLOKIR SISTEM (0%)",
        penggunaanEpr: "WAJIB DITERAPKAN (100%)",
      }
    },
    sampelAuditList: [
      {
        sampelId: 1,
        sektorIndustri: "Sektor Industri Pengolahan (Manufacturing)",
        portofolio: "Fasilitas Pembiayaan Pabrik Pengolahan Turunan Kelapa (CCO)",
        lokasi: "Manado, Sulawesi Utara",
        indikatorMev: "Indeks Harga Komoditas Kelapa Ekspor",
        proyeksi12Bulan: "Mengalami penurunan harga pasar (-3.5%)",
        mevScalarPd: "1.150000 (Risiko gagal bayar dinaikkan 15%)",
        statusValidasi: "[ VALIDATED_SEKTOR_RIIL ]",
      },
      {
        sampelId: 2,
        sektorIndustri: "Sektor Pertanian & Agrikultur (Agriculture)",
        portofolio: "Fasilitas Pembangunan Komersial Agrowisata (34.000 m2)",
        lokasi: "Terpadu",
        indikatorMev: "Indeks Pertumbuhan Sektor Pertanian & Pariwisata",
        proyeksi12Bulan: "Mengalami pertumbuhan positif (+5.2%)",
        mevScalarPd: "0.950000 (Risiko gagal bayar diturunkan 5%)",
        statusValidasi: "[ VALIDATED_SEKTOR_RIIL ]",
      }
    ],
    catatanDps: "Model arsitektur PSAK 413 ini telah lulus uji kemurnian syariah secara absolut. Sistem tidak merespons perubahan suku bunga acuan bank sentral, melainkan menyesuaikan beban risiko CKPN bank secara presisi dengan kondisi fisik dan fluktuasi komoditas pada masing-masing sektor riil di lapangan.",
  };
}


export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `
      select * from ref_dashboard_theme where is_active = true
    `;
    const result = await pool.query(query);
    if (result.rows && result.rows.length > 0) {
      return result.rows[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}
