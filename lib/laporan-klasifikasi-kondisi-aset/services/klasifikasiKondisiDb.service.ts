import { getPool } from "@/lib/db";
import { ReportKlasifikasiKondisiData } from "@/lib/laporan-klasifikasi-kondisi-aset/types/klasifikasiKondisi";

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

export async function getLaporanKlasifikasiKondisiFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportKlasifikasiKondisiData> {
  const pool = await getPool();

  const defaultPeriode = await getDefaultPeriode();
  const start = periodeStart || defaultPeriode;
  const end = periodeEnd || defaultPeriode;

  // Fetch Bank Name from Ref_NamaBank
  const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].KETERANGAN
    ? qBank.rows[0].KETERANGAN
    : "PT BANK SYARIAH XYZ";

  const userQuery = `
    select a.keterangan as grade_kondisi 
    ,count(b.nomor_rekening) as jumlah_aset
    ,sum(coalesce(nilai_agunan,0)) as nilai_awal_nrv
    ,sum(coalesce(nominal_haircut,0)+coalesce(nominal_biaya,0)+coalesce(nominal_vintage,0)) as penurunan_fisik
    ,sum(coalesce(effectivecollateralvalue,0)) as adjusted_nrv
    ,coalesce(b.tanggal_laporan,'1900-01-01') as tanggal_posisidata
    from ref_assetcondition a
    left join lgd_collateral_recovery b on a.sandi = b.asset_condition and flag = 'ASSET_DAMAGED'
    where coalesce(b.tanggal_laporan,'1900-01-01') between @periodeStart and @periodeEnd
    group by a.keterangan,b.tanggal_laporan
  `;

  let meta = {
    bankName: bankName,
    tanggalPosisiData: "N/A",
    tanggalCetak: "06 Agustus 2026",
    dasarPemotongan: "Maximum Penalty Rule (Haircut vs Ujrah Perbaikan)",
    wormSignature: "8a7b6c5d4e3f2a1b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f",
    startDate: start,
    endDate: end,
  };
  let data: any[] = [];

  const formatDateId = (dateObj: Date | null | undefined) => {
    if (!dateObj || isNaN(new Date(dateObj).getTime())) return "";
    const dt = new Date(dateObj);
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const d = dt.getDate().toString().padStart(2, '0');
    return `${d} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  };

  try {
    const qData = await pool.request()
      .input("periodeStart", '' /* sql.Date */, new Date(start))
      .input("periodeEnd", '' /* sql.Date */, new Date(end))
      .query(userQuery);

    if (qData.rows && qData.rows.length > 0) {
      // Find the first valid date for meta
      const firstRowWithDate = qData.rows.find(r => r.Tanggal_PosisiData && r.Tanggal_PosisiData !== '1900-01-01' && !(r.Tanggal_PosisiData instanceof Date && r.Tanggal_PosisiData.getFullYear() === 1900));
      if (firstRowWithDate) {
        meta.tanggalPosisiData = formatDateId(firstRowWithDate.Tanggal_PosisiData) || "N/A";
      }

      data = qData.rows.map(row => ({
        gradeKondisi: row.Grade_Kondisi || "-",
        jumlahAset: Number(row.Jumlah_Aset) || 0,
        nilaiAwal: Number(row.Nilai_Awal_NRV) || 0,
        penurunanFisik: Number(row.Penurunan_Fisik) || 0,
        adjustedNrv: Number(row.Adjusted_NRV) || 0,
      }));
    }
  } catch (error) {
    console.error("Error executing klasifikasi kondisi query:", error);
  }

  return {
    meta,
    data,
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
