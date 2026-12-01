import { getPool } from "@/lib/db";
import { ReportKlasifikasiKondisiData } from "@/lib/laporan-klasifikasi-kondisi-aset/types/klasifikasiKondisi";

export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
       from ref_currentdate limit 1
    `);
    if (q.rows.length > 0 && q.rows[0].datenow) {
      return q.rows[0].datenow;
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

  // Fetch Bank Name from ref_namabank
  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT BANK SYARIAH XYZ";

  const userQuery = `
    select a.keterangan as grade_kondisi 
    ,count(b.nomor_rekening) as jumlah_aset
    ,sum(coalesce(nilai_agunan, 0)) as nilai_awal_nrv
    ,sum(coalesce(nominal_haircut, 0) + coalesce(nominal_biaya, 0) + coalesce(nominal_vintage, 0)) as penurunan_fisik
    ,sum(coalesce(effectivecollateralvalue, 0)) as adjusted_nrv
    ,to_char(coalesce(b.tanggal_laporan, date '1900-01-01'), 'YYYY-MM-DD') as tanggal_posisidata
    from ref_assetcondition a
    left join lgd_collateral_recovery b on a.sandi = b.asset_condition and flag = 'ASSET_DAMAGED'
    where to_char(coalesce(b.tanggal_laporan, date '1900-01-01'), 'YYYY-MM-DD') between $1 and $2
    group by a.keterangan, b.tanggal_laporan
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

  const formatDateId = (dateVal: string | Date | null | undefined) => {
    if (!dateVal || isNaN(new Date(dateVal).getTime())) return "";
    const dt = new Date(dateVal);
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const d = dt.getDate().toString().padStart(2, '0');
    return `${d} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  };

  try {
    const qData = await pool.query(userQuery, [start, end]);

    if (qData.rows && qData.rows.length > 0) {
      // Find the first valid date for meta
      const firstRowWithDate = qData.rows.find((r: any) => r.tanggal_posisidata && r.tanggal_posisidata !== '1900-01-01');
      if (firstRowWithDate) {
        meta.tanggalPosisiData = formatDateId(firstRowWithDate.tanggal_posisidata) || "N/A";
      }

      data = qData.rows.map((row: any) => ({
        gradeKondisi: row.grade_kondisi || "-",
        jumlahAset: Number(row.jumlah_aset) || 0,
        nilaiAwal: Number(row.nilai_awal_nrv) || 0,
        penurunanFisik: Number(row.penurunan_fisik) || 0,
        adjustedNrv: Number(row.adjusted_nrv) || 0,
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
