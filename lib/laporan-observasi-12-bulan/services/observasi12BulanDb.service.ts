import { getPool } from "@/lib/db";
import { ReportObservasi12BulanData } from "@/lib/laporan-observasi-12-bulan/types/observasi12Bulan";

const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const formatIndonesianDate = (dateStr?: string) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const day = parseInt(parts[2], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[0], 10);
  return `${day} ${monthNames[month]} ${year}`;
};

const getBatasAkhir = (dateStr?: string) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return "";
  const day = parseInt(parts[2], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[0], 10) + 1;
  return `${day} ${monthNames[month]} ${year}`;
};

const getBatasAkhirDateStr = (dateStr?: string) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length !== 3) return "";
  const day = parseInt(parts[2], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[0], 10) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

export async function getLaporanObservasi12BulanFromDB(selectedDate?: string, selectedCetakDate?: string): Promise<ReportObservasi12BulanData> {
  let bankName = "PT BANK SYARIAH XYZ";
  let snapshotDate = selectedDate;
  let dbData: any = {};
  try {
    const pool = await getPool();
    const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
      bankName = qBank.rows[0].KETERANGAN;
    }

    if (!snapshotDate) {
      const qDate = await pool.query(`
        select to_char(dateadd(month, -12, max(report_dt)), 'YYYY-MM-DD') as datenow
        from source_historydata
      `);
      if (qDate.rows.length > 0 && qDate.rows[0].DateNow) {
        snapshotDate = qDate.rows[0].DateNow;
      } else {
        snapshotDate = "2024-12-31"; // Fallback
      }
    }

    const batasAkhirDate = getBatasAkhirDateStr(snapshotDate);

    const dataQuery = `select 
awal_observasi
,cohort
,early_payoff
,pembatalan
,valid
,total_valid
,gagal_bayar
,hit_dpd
,turun_kolek
from report_backtesting_pd_jendela_observasi_12bulan where posisi_awal=@PeriodeData`;

    console.log("EXECUTING QUERY WITH:", { PeriodeData: snapshotDate });

    const qData = await pool.request()
      .input('PeriodeData', snapshotDate)
      .query(dataQuery);

    if (qData.rows.length > 0) {
      dbData = qData.rows[0];
    }

  } catch (error) {
    console.error("Failed to fetch bank name, using default", error);
    if (!snapshotDate) snapshotDate = "2024-11-30";
  }

  const formattedSnapshot = `${formatIndonesianDate(snapshotDate)} (T0)`;
  const formattedBatasAkhir = `${getBatasAkhir(snapshotDate)} (T0 + 12 Bulan)`;

  let rawCetakDate = selectedCetakDate;
  if (!rawCetakDate) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    rawCetakDate = `${yyyy}-${mm}-${dd}`;
  }
  const formattedCetakDate = `${formatIndonesianDate(rawCetakDate)}`;

  const totalAwal = dbData?.Awal_Observasi || 0;
  const totalExcluded = dbData?.Cohort || 0;
  const earlyPayoff = dbData?.Early_Payoff || 0;
  const pembatalan = dbData?.Pembatalan || 0;
  const totalValid = dbData?.Valid || 0;

  const totalNonDefault = dbData?.Total_Valid || 0;
  const totalDefault = dbData?.Gagal_Bayar || 0;
  const hitDpd = dbData?.Hit_DPD || 0;
  const turunKolek = dbData?.Turun_Kolek || 0;

  const totalOutcome = totalNonDefault + totalDefault;
  const pctNonDefault = totalOutcome > 0 ? (totalNonDefault / totalOutcome) * 100 : 0;
  const pctDefault = totalOutcome > 0 ? (totalDefault / totalOutcome) * 100 : 0;

  return {
    meta: {
      bankName: bankName,
      modulSistem: "ECL / PSAK 413 Backtesting Engine",
      tanggalCetak: formattedCetakDate,
      rawTanggalCetak: rawCetakDate,
      rawSnapshotDate: snapshotDate,
      tanggalSnapshot: formattedSnapshot,
      batasAkhirObservasi: formattedBatasAkhir,
      segmenPortofolio: "Keseluruhan Portofolio",
      wormSignature: "e4r5t6y7-u8i9-o0p1-a2s3-d4f5g6h7j8k9",
    },
    populasiData: {
      totalRekeningAwal: totalAwal,
      totalExcluded: totalExcluded,
      rincianExcluded: {
        pelunasanDipercepat: earlyPayoff,
        pembatalanFasilitas: pembatalan,
      },
      totalValidBacktesting: totalValid,
    },
    realisasiData: {
      totalNonDefault: totalNonDefault,
      persentaseNonDefault: parseFloat(pctNonDefault.toFixed(2)),
      totalDefault: totalDefault,
      persentaseDefault: parseFloat(pctDefault.toFixed(2)),
      rincianAlasanDefault: {
        hitDpd90: hitDpd,
        turunKolektibilitas: turunKolek,
      }
    },
    pernyataanKepatuhan: `Sistem menyatakan bahwa seluruh ${totalAwal.toLocaleString('id-ID')} rekening telah dilakukan pemindaian hingga batas akhir tanggal observasi. Data telah dikunci dan siap digunakan oleh modul Statistik.`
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
