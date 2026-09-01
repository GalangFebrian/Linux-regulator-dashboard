import { getPool } from "@/lib/db";
import { ReportCkpnData } from "@/lib/laporan-ckpn/types/ckpn";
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


export async function getLaporanCkpnFromDB(
  periodeStart?: string,
  periodeEnd?: string,
  periodeLaporan?: string,
  segment?: string,
  bucket?: string,
  metodeCkpn?: string,
  jenisAkad?: string,
  searchQuery?: string
): Promise<ReportCkpnData> {
  const defaultDate = await getDefaultPeriode();
  periodeStart = periodeStart || defaultDate;
  periodeEnd = periodeEnd || defaultDate;

  let bankName = "PT MADANI INTELSYSDATA";
  let tanggalPosisiData = "N/A";

  if (periodeStart) {
    const dt = new Date(periodeStart);
    if (!isNaN(dt.getTime())) {
      const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];
      tanggalPosisiData = `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
    }
  }

  let data: any[] = [];
  const filterOptions = {
    periodeLaporan: [] as any[],
    segment: [] as any[],
    bucket: [] as any[],
    metodeCkpn: [] as any[],
    jenisAkad: [] as any[]
  };

  try {
    const pool = await getPool();

    // Fetch Bank Name
    try {
      const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
      if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
        bankName = qBank.recordset[0].KETERANGAN;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Filter Options
    try {
      const qPeriode = await pool.request().query(`select SANDI,Sandi+' - '+KETERANGAN as KETERANGAN from Ref_PeriodePelaporan where Sandi in ('D','W','M')`);
      filterOptions.periodeLaporan = qPeriode.recordset.map(r => ({ sandi: r.SANDI, keterangan: r.KETERANGAN }));

      const qSegment = await pool.request().query(`select id as Sandi,LTRIM(SUBSTRING([name], CHARINDEX('-', [name]) + 1, LEN([name]))) as Keterangan from segment where KodeForm='ECL' and id!='99'`);
      filterOptions.segment = qSegment.recordset.map(r => ({ sandi: r.Sandi, keterangan: r.Keterangan }));

      const qBucket = await pool.request().query(`select bucket_group from bucket_group`);
      filterOptions.bucket = qBucket.recordset.map(r => ({ sandi: r.bucket_group, keterangan: r.bucket_group }));

      const qMetode = await pool.request().query(`select Sandi,Keterangan from Ref_MetodePerhitunganCKPN`);
      filterOptions.metodeCkpn = qMetode.recordset.map(r => ({ sandi: r.Sandi, keterangan: r.Keterangan }));

      const qJenisAkad = await pool.request().query(`select SANDI,KETERANGAN from Ref_JenisAkad`);
      filterOptions.jenisAkad = qJenisAkad.recordset.map(r => ({ sandi: r.SANDI, keterangan: r.KETERANGAN }));
    } catch (err) {
      console.warn("Failed to fetch filter options", err);
    }

    try {
      let query = `
        select TOP 2000
        a.Tanggal_Laporan as Tanggal_Laporan,
        a.Nomor_Kontrak as Nomor_Kontrak,
        b.CIF as CIF,
        b.Nama_Debitur as Nama_Debitur,
        a.Branch_Code as Kode_Cabang,
        a.Segment as Segment,
        a.DPD as DPD,
        a.Bucket as Bucket,
        a.Stage as Stage,
        b.Kode_Valuta as Jenis_Valuta,
        a.Plafond as Plafond,
        a.Outstanding as Outstanding,
        b.Baki_Debet_Original_Currency as Nilai_DalamMata_UangAsal,
        a.Nilai_Agunan as Nilai_Agunan,
        a.EIR as EIR,
        a.[Status] as Status,
        ECL_Individual as ECL_Individual,
        ECL_Normal_Pokok as CKPN_Normal_Pokok,
        ECL_Worst_Pokok as CKPN_WORST_Pokok,
        ECL_Best_Pokok as CKPN_BEST_Pokok,
        ECL_Normal_Bunga as CKPN_Normal_Bunga,
        ECL_Worst_Bunga as CKPN_WORST_Bunga,
        ECL_Best_Bunga as CKPN_BEST_Bunga,
        a.ECL_Final as ECL_Final,
        isnull(a.ECL_Original,0) as ECL_Original,
        isnull(a.ecl_FinalSystem,0) as ECL_FinalSystem ,
        isnull(Approve,'R') as Approve,
        a.Flag_StatusData as Flag_StatusData,
        a.Periode_Laporan

        from dbo.CKPN_Final as a
        inner join Kredit as b on a.Nomor_Kontrak = b.Nomor_rekening and a.Tanggal_Laporan = b.Tanggal_Laporan
        WHERE 1=1
      `;

      const request = pool.request();

      if (periodeStart) {
        query += ` AND a.Tanggal_Laporan = @PosisiData`;
        request.input("PosisiData", sql.Date, periodeStart);
      }

      if (periodeLaporan && periodeLaporan !== 'ALL') {
        query += ` AND a.Periode_Laporan = @PeriodeLaporan`;
        request.input("PeriodeLaporan", sql.VarChar, periodeLaporan);
      }
      if (segment && segment !== 'ALL') {
        query += ` AND a.Segment IN (@Segment)`;
        request.input("Segment", sql.VarChar, segment);
      }
      if (bucket && bucket !== 'ALL') {
        query += ` AND a.Bucket LIKE @Bucket`;
        request.input("Bucket", sql.VarChar, bucket);
      }
      if (metodeCkpn && metodeCkpn !== 'ALL') {
        query += ` AND a.[Status] = @Status`;
        request.input("Status", sql.VarChar, metodeCkpn);
      }
      if (jenisAkad && jenisAkad !== 'ALL') {
        query += ` AND b.Jenis_Akad = @jenisAkad`;
        request.input("jenisAkad", sql.VarChar, jenisAkad);
      }

      if (searchQuery) {
        query += ` AND (a.Nomor_Kontrak LIKE @search OR b.CIF LIKE @search)`;
        request.input("search", sql.VarChar, `%${searchQuery}%`);
      }

      const qData = await request.query(query);

      data = qData.recordset;
    } catch (e) {
      console.error("Error executing report query:", e);
    }
  } catch (error) {
    console.error("Error getting connection pool:", error);
  }

  return JSON.parse(JSON.stringify({
    meta: {
      bankName,
      tanggalProses: tanggalPosisiData,
      tanggalCetak: new Date().toLocaleDateString("id-ID"),
      startDate: periodeStart,
      endDate: periodeEnd,
      filterOptions
    },
    data,
  }));
}
