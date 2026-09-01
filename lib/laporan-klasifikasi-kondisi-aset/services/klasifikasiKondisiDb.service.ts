import { getPool } from "@/lib/db";
import { ReportKlasifikasiKondisiData } from "@/lib/laporan-klasifikasi-kondisi-aset/types/klasifikasiKondisi";
import sql from "mssql";
export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.request().query(`
      SELECT TOP 1 CONVERT(varchar(10), EOMONTH(DATEADD(m,-1,DateNow)), 120) AS DateNow
      FROM Ref_CurrentDate
    `);
    if (q.recordset.length > 0 && q.recordset[0].DateNow) {
      return q.recordset[0].DateNow;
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
  const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT BANK SYARIAH XYZ";

  const userQuery = `
    select a.KETERANGAN as Grade_Kondisi 
    ,Count(b.Nomor_Rekening) as Jumlah_Aset
    ,SUM(isnull(Nilai_Agunan,0)) as Nilai_Awal_NRV
    ,SUM(isnull(Nominal_Haircut,0)+isnull(Nominal_Biaya,0)+isnull(Nominal_Vintage,0)) as Penurunan_Fisik
    ,SUM(isnull(EffectiveCollateralValue,0)) as Adjusted_NRV
    ,isnull(b.Tanggal_Laporan,'1900-01-01') as Tanggal_PosisiData
    from Ref_AssetCondition A
    left join LGD_Collateral_Recovery B on a.SANDI = b.asset_condition and Flag = 'ASSET_DAMAGED'
    where isnull(b.Tanggal_Laporan,'1900-01-01') BETWEEN @periodeStart AND @periodeEnd
    group by a.KETERANGAN,b.Tanggal_Laporan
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
      .input("periodeStart", sql.Date, new Date(start))
      .input("periodeEnd", sql.Date, new Date(end))
      .query(userQuery);

    if (qData.recordset && qData.recordset.length > 0) {
      // Find the first valid date for meta
      const firstRowWithDate = qData.recordset.find(r => r.Tanggal_PosisiData && r.Tanggal_PosisiData !== '1900-01-01' && !(r.Tanggal_PosisiData instanceof Date && r.Tanggal_PosisiData.getFullYear() === 1900));
      if (firstRowWithDate) {
        meta.tanggalPosisiData = formatDateId(firstRowWithDate.Tanggal_PosisiData) || "N/A";
      }

      data = qData.recordset.map(row => ({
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
      SELECT * FROM Ref_Dashboard_Theme where is_active='1'
    `;
    const result = await pool.request().query(query);
    if (result.recordset && result.recordset.length > 0) {
      return result.recordset[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}
