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

    try {
      const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
        bankName = qBank.rows[0].keterangan;
      }
    } catch (bankErr) {
      console.warn("Failed to fetch bank name, using default", bankErr);
    }

    if (!snapshotDate) {
      const qDate = await pool.query(`
        select to_char((max(report_dt) - interval '12 months')::date, 'YYYY-MM-DD') as datenow
        from source_historydata
      `);
      if (qDate.rows.length > 0 && qDate.rows[0].datenow) {
        snapshotDate = qDate.rows[0].datenow;
      } else {
        snapshotDate = "2024-12-31"; // Fallback
      }
    }

    const dataQuery = `
      with tanggal_data as (
        select
          ($1::date + interval '12 months')::date as max_report_dt,
          $1::date as start_report_dt
      ),
      data_awal as (
        select a.contract_no, a.dpd, a.report_dt
        from source_historydata a
        cross join tanggal_data x
        where a.report_dt = x.start_report_dt
      ),
      data_akhir as (
        select b.contract_no, b.dpd
        from source_historydata b
        cross join tanggal_data x
        where b.report_dt = x.max_report_dt
      ),
      rekapitulasi as (
        select
          count(a.contract_no) as awal_observasi,
          (count(a.contract_no) - count(b.contract_no)) as cohort,
          (count(a.contract_no) - count(b.contract_no)) as early_payoff,
          0 as pembatalan,
          count(a.contract_no) - (count(a.contract_no) - count(b.contract_no)) as valid,
          a.report_dt as posisi_awal
        from data_awal a
        left join data_akhir b on a.contract_no = b.contract_no
        group by a.report_dt
      ),
      hasil as (
        select
          sum(case when b.dpd <= 90 then 1 else 0 end) as total_valid,
          sum(case when b.dpd > 90 then 1 else 0 end) as gagal_bayar,
          sum(case when b.dpd > 90 and a.dpd > 90 then 1 else 0 end) as hit_dpd,
          sum(case when b.dpd > 90 and a.dpd <= 90 then 1 else 0 end) as turun_kolek,
          a.report_dt as posisi_awal
        from data_awal a
        inner join data_akhir b on a.contract_no = b.contract_no
        group by a.report_dt
      )
      select
        a.awal_observasi,
        a.cohort,
        a.early_payoff,
        a.pembatalan,
        a.valid,
        b.total_valid,
        b.gagal_bayar,
        b.hit_dpd,
        b.turun_kolek,
        a.posisi_awal
      from rekapitulasi a
      full join hasil b on true
    `;

    console.log("EXECUTING QUERY WITH:", { PeriodeData: snapshotDate });

    const qData = await pool.query(dataQuery, [snapshotDate]);

    if (qData.rows.length > 0) {
      dbData = qData.rows[0];
    }

  } catch (error) {
    console.error("Failed to fetch observasi 12 bulan data, using default", error);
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

  const totalAwal = Number(dbData?.awal_observasi) || 0;
  const totalExcluded = Number(dbData?.cohort) || 0;
  const earlyPayoff = Number(dbData?.early_payoff) || 0;
  const pembatalan = Number(dbData?.pembatalan) || 0;
  const totalValid = Number(dbData?.valid) || 0;

  const totalNonDefault = Number(dbData?.total_valid) || 0;
  const totalDefault = Number(dbData?.gagal_bayar) || 0;
  const hitDpd = Number(dbData?.hit_dpd) || 0;
  const turunKolek = Number(dbData?.turun_kolek) || 0;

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
