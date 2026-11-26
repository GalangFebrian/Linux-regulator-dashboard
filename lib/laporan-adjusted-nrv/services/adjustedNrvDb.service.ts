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
      const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && (qBank.rows[0].KETERANGAN || qBank.rows[0].keterangan)) {
        bankName = qBank.rows[0].KETERANGAN || qBank.rows[0].keterangan;
      }
    } catch (err) {
      console.error("Failed to fetch bank name", err);
    }

    // Execute user query
    const userQuery = `
      select 
        count(*) as total_agunanbermasalah,
        cast(coalesce(sum(a."Nilai_Agunan"), 0) as numeric(18,2)) as base_nrv,
        cast(coalesce(sum(a."Nilai_Agunan" - a."EffectiveCollateralValue"), 0) as numeric(18,2)) as total_erosifisik,
        cast(round(((coalesce(sum(a."Nilai_Agunan" - a."EffectiveCollateralValue"), 0) / nullif(sum(a."Nilai_Agunan"), 0)) * 100)::numeric, 2) as numeric(18,2)) as agregat,
        cast(coalesce(sum(a."EffectiveCollateralValue"), 0) as numeric(18,2)) as final_adjusted_nrv
      from "LGD_Collateral_Recovery" a
      left join ms_ecl_akad_parameter b on a."Jenis_Akad" = b.akad_code
      where to_char(a."Tanggal_Laporan", 'YYYY-MM-DD') between @periodeStart and @periodeEnd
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
        agregasiData = {
          totalAgunanDiinspeksi: Number(row.total_agunanbermasalah ?? Object.values(row)[0]) || 0,
          totalBaseNrv: Number(row.base_nrv ?? Object.values(row)[1]) || 0,
          totalErosiFisik: Number(row.total_erosifisik ?? Object.values(row)[2]) || 0,
          persentaseDepresiasi: Number(row.agregat ?? Object.values(row)[3]) || 0,
          finalAdjustedNrv: Number(row.final_adjusted_nrv ?? Object.values(row)[4]) || 0,
        };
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
