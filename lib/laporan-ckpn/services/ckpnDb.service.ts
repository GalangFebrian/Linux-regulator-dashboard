import { getPool } from "@/lib/db";
import { ReportCkpnData } from "@/lib/laporan-ckpn/types/ckpn";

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
      const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
        bankName = qBank.rows[0].KETERANGAN;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Filter Options
    try {
      const qPeriode = await pool.query(`select sandi,sandi+' - '+keterangan as keterangan from ref_periodepelaporan where sandi in ('D','W','M')`);
      filterOptions.periodeLaporan = qPeriode.rows.map(r => ({ sandi: r.SANDI, keterangan: r.KETERANGAN }));

      const qSegment = await pool.query(`select id as sandi,ltrim(substring(name, strpos(name, '-') + 1, length(name))) as keterangan from segment where kodeform='ECL' and id!='99'`);
      filterOptions.segment = qSegment.rows.map(r => ({ sandi: r.Sandi, keterangan: r.Keterangan }));

      const qBucket = await pool.query(`select bucket_group from bucket_group`);
      filterOptions.bucket = qBucket.rows.map(r => ({ sandi: r.bucket_group, keterangan: r.bucket_group }));

      const qMetode = await pool.query(`select sandi,keterangan from ref_metodeperhitunganckpn`);
      filterOptions.metodeCkpn = qMetode.rows.map(r => ({ sandi: r.Sandi, keterangan: r.Keterangan }));

      const qJenisAkad = await pool.query(`select sandi,keterangan from ref_jenisakad`);
      filterOptions.jenisAkad = qJenisAkad.rows.map(r => ({ sandi: r.SANDI, keterangan: r.KETERANGAN }));
    } catch (err) {
      console.warn("Failed to fetch filter options", err);
    }

    try {
      let query = `
        select top 2000
        a.tanggal_laporan as tanggal_laporan,
        a.nomor_kontrak as nomor_kontrak,
        b.cif as cif,
        b.nama_debitur as nama_debitur,
        a.branch_code as kode_cabang,
        a.segment as segment,
        a.dpd as dpd,
        a.bucket as bucket,
        a.stage as stage,
        b.kode_valuta as jenis_valuta,
        a.plafond as plafond,
        a.outstanding as outstanding,
        b.baki_debet_original_currency as nilai_dalammata_uangasal,
        a.nilai_agunan as nilai_agunan,
        a.eir as eir,
        a.status as status,
        ecl_individual as ecl_individual,
        ecl_normal_pokok as ckpn_normal_pokok,
        ecl_worst_pokok as ckpn_worst_pokok,
        ecl_best_pokok as ckpn_best_pokok,
        ecl_normal_bunga as ckpn_normal_bunga,
        ecl_worst_bunga as ckpn_worst_bunga,
        ecl_best_bunga as ckpn_best_bunga,
        a.ecl_final as ecl_final,
        coalesce(a.ecl_original,0) as ecl_original,
        coalesce(a.ecl_finalsystem,0) as ecl_finalsystem ,
        coalesce(approve,'R') as approve,
        a.flag_statusdata as flag_statusdata,
        a.periode_laporan

        from dbo.ckpn_final as a
        inner join kredit as b on a.nomor_kontrak = b.nomor_rekening and a.tanggal_laporan = b.tanggal_laporan
        where 1=1
      `;

      const request = pool.request();

      if (periodeStart) {
        query += ` AND a.Tanggal_Laporan = @PosisiData`;
        request.input("PosisiData", '' /* sql.Date */, periodeStart);
      }

      if (periodeLaporan && periodeLaporan !== 'ALL') {
        query += ` AND a.Periode_Laporan = @PeriodeLaporan`;
        request.input("PeriodeLaporan", '' /* sql.VarChar */, periodeLaporan);
      }
      if (segment && segment !== 'ALL') {
        query += ` AND a.Segment IN (@Segment)`;
        request.input("Segment", '' /* sql.VarChar */, segment);
      }
      if (bucket && bucket !== 'ALL') {
        query += ` AND a.Bucket LIKE @Bucket`;
        request.input("Bucket", '' /* sql.VarChar */, bucket);
      }
      if (metodeCkpn && metodeCkpn !== 'ALL') {
        query += ` AND a.[Status] = @Status`;
        request.input("Status", '' /* sql.VarChar */, metodeCkpn);
      }
      if (jenisAkad && jenisAkad !== 'ALL') {
        query += ` AND b.Jenis_Akad = @jenisAkad`;
        request.input("jenisAkad", '' /* sql.VarChar */, jenisAkad);
      }

      if (searchQuery) {
        query += ` AND (a.Nomor_Kontrak LIKE @search OR b.CIF LIKE @search)`;
        request.input("search", '' /* sql.VarChar */, `%${searchQuery}%`);
      }

      const qData = await request.query(query);

      data = qData.rows;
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
