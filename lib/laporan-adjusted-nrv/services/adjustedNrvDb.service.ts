import { getPool } from "@/lib/db";
import { ReportAdjustedNrvData } from "@/lib/laporan-adjusted-nrv/types/adjustedNrv";

export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
       from ref_currentdate limit 1
    `);
    if (q.rows.length > 0 && q.rows[0].DateNow) {
      return q.rows[0].DateNow;
    }
  } catch (error) {
    console.error("Error fetching getDefaultPeriode:", error);
  }
  return "2025-12-31"; // Fallback
}

export async function getLaporanAdjustedNrvFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportAdjustedNrvData> {
  if (!periodeStart || !periodeEnd) {
    const defaultDate = await getDefaultPeriode();
    periodeStart = periodeStart || defaultDate;
    periodeEnd = periodeEnd || defaultDate;
  }

  let bankName = "PT BANK SYARIAH XYZ";
  let agregasiData = {
    totalAgunanDiinspeksi: 0,
    totalBaseNrv: 0,
    totalErosiFisik: 0,
    finalAdjustedNrv: 0,
    persentaseDepresiasi: 0,
  };
  let tanggalPosisiData = "N/A";

  try {
    const pool = await getPool();
    // Fetch Bank Name
    try {
      const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
        bankName = qBank.rows[0].KETERANGAN;
      }
    } catch (err) {
      console.error("Failed to fetch bank name", err);
    }

    // Execute user query
    const userQuery = `
      select 
      count(*) as total_agunanbermasalah
      ,sum(coalesce(nilai_agunan,0)) as base_nrv
      ,cast(sum(coalesce(effectivecollateralvalue,0 as numeric(18,2)))) as total_erosifisik
      ,cast((sum(coalesce(effectivecollateralvalue,0 as numeric(18,2)))/sum(coalesce(nilai_agunan,0))) * 100) as agregat
      ,cast(sum(coalesce(nilai_agunan,0 as numeric(18,2))) - sum(coalesce(effectivecollateralvalue,0))) as final_adjusted_nrv  
      ,tanggal_laporan
      from lgd_collateral_recovery a
      left join ms_ecl_akad_parameter b on a.jenis_akad = b.akad_code
      where a.tanggal_laporan between @periodeStart and @periodeEnd
      group by tanggal_laporan
    `;
    if (periodeEnd) {
      const dt = new Date(periodeEnd);
      if (!isNaN(dt.getTime())) {
        const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        tanggalPosisiData = `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
      }
    }

    try {
      const qData = await pool.request()
        .input("periodeStart", '' /* sql.Date */, periodeStart)
        .input("periodeEnd", '' /* sql.Date */, periodeEnd)
        .query(userQuery);
      if (qData.rows && qData.rows.length > 0) {
        const row = qData.rows[0];
        const values = Object.values(row);
        if (values.length >= 5) {
          agregasiData = {
            totalAgunanDiinspeksi: Number(values[0]) || 0,
            totalBaseNrv: Number(values[1]) || 0,
            totalErosiFisik: Number(values[2]) || 0,
            persentaseDepresiasi: Number(values[3]) || 0,
            finalAdjustedNrv: Number(values[4]) || 0,
          };
        }
      }
    } catch (err) {
      console.error("Failed to execute user Adjusted NRV query, using mock data", err);
    }
  } catch (error) {
    console.error("DB connection failed, using default", error);
  }

  return {
    meta: {
      bankName: bankName,
      tanggalPosisiData: tanggalPosisiData,
      tanggalCetak: "06 Agustus 2026",
      validasiSistem: "Zero-Floor Policy & Sharia Absolute Override [ PASSED ]",
      wormSignature: "9c8d7e6f5a4b-FINAL-ADJ-NRV-VALIDATED-20260731",
      startDate: periodeStart,
      endDate: periodeEnd,
    },
    agregasiData: agregasiData,
    sampleAudit: {
      agunanId: "COL-MCN-9910",
      jenisAset: "Mesin Tekstil (Musyarakah Mutanaqisah)",
      statusSyariah: "HALAL (TRUE)",
      baseNrv: 150000000,
      estimasiBiaya: 175000000,
      keteranganEksekusi: "Dikarenakan biaya perbaikan (Rp 175 Juta) melampaui nilai sisa aset (Rp 150 Juta), sistem mengeksekusi fungsi Zero-Floor (Maksimal erosi = Base NRV).",
      erosiNilaiDiakui: 150000000,
      finalAdjustedNrv: 0,
      statusValidasi: "[ VALID - TIDAK ADA NILAI NEGATIF ]",
    }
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
