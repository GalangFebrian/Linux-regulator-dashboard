import { getPool } from "@/lib/db";
import { ReportCkpnData } from "@/lib/laporan-ckpn/types/ckpn";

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
      const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
        bankName = qBank.rows[0].keterangan;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Filter Options (independent blocks so missing reference tables do not block others)
    try {
      const qPeriode = await pool.query(`select sandi, sandi || ' - ' || keterangan as keterangan from ref_periodepelaporan where sandi in ('D','W','M') order by sandi asc`);
      filterOptions.periodeLaporan = qPeriode.rows.map((r: any) => ({ sandi: r.sandi, keterangan: r.keterangan }));
    } catch (err) {
      console.warn("Failed to fetch periodeLaporan filter options, using fallback", err);
    }
    if (filterOptions.periodeLaporan.length === 0) {
      filterOptions.periodeLaporan = [
        { sandi: "D", keterangan: "D - Harian" },
        { sandi: "W", keterangan: "W - Mingguan" },
        { sandi: "M", keterangan: "M - Bulanan" },
      ];
    }

    try {
      const qSegment = await pool.query(`select id as sandi, ltrim(substring(name, strpos(name, '-') + 1, length(name))) as keterangan from segment where kodeform = 'ECL' and id != 99 order by id asc`);
      filterOptions.segment = qSegment.rows.map((r: any) => ({ sandi: r.sandi, keterangan: r.keterangan }));
    } catch (err) {
      console.warn("Failed to fetch segment filter options", err);
    }

    try {
      const qBucket = await pool.query(`select distinct bucket_group from bucket_group order by bucket_group asc`);
      filterOptions.bucket = qBucket.rows.map((r: any) => ({ sandi: r.bucket_group, keterangan: r.bucket_group }));
    } catch (err) {
      console.warn("Failed to fetch bucket filter options", err);
    }

    try {
      const qMetode = await pool.query(`select sandi, keterangan from ref_metodeperhitunganckpn order by sandi asc`);
      filterOptions.metodeCkpn = qMetode.rows.map((r: any) => ({ sandi: r.sandi, keterangan: r.keterangan }));
    } catch (err) {
      console.warn("Failed to fetch metodeCkpn filter options, using fallback", err);
    }
    if (filterOptions.metodeCkpn.length === 0) {
      filterOptions.metodeCkpn = [
        { sandi: "K", keterangan: "K - Kolektif" },
        { sandi: "I", keterangan: "I - Individual" },
      ];
    }

    try {
      const qJenisAkad = await pool.query(`select sandi, keterangan from ref_jenisakad order by sandi asc`);
      filterOptions.jenisAkad = qJenisAkad.rows.map((r: any) => ({ sandi: r.sandi, keterangan: r.keterangan }));
    } catch (err) {
      console.warn("Failed to fetch jenisAkad filter options", err);
    }

    try {
      let query = `
        with active_individual as (
          select distinct on (no_rekening)
            no_rekening,
            tgl_penilaian,
            coalesce(ecl_individual, 0) as ecl_individual,
            dasar_penilaian,
            approval_id
          from fact_ecl_individual
          where coalesce(is_active, 1) = 1
          order by no_rekening, tgl_penilaian desc
        ),
        ckpn_base as (
          select
            a.tgl_proses as tanggal_laporan,
            a.no_rekening as nomor_kontrak,
            a.kode_segment,
            a.stage_psak::text as stage,
            a.ultimate_ead,
            a.ead_secured,
            case when fi.no_rekening is not null then 'I' else coalesce(nullif(a.status, ''), 'K') end as status,
            coalesce(fi.ecl_individual, 0)::numeric as ecl_individual,
            case when fi.no_rekening is not null then coalesce(fi.ecl_individual, 0) else coalesce(a.total_nominal_ckpn, 0) end as ecl_final,
            coalesce(a.total_nominal_ckpn_ori, a.total_nominal_ckpn, 0) as ecl_original,
            coalesce(a.total_nominal_ckpn, 0) as ecl_finalsystem,
            case
              when fi.no_rekening is not null then
                case when fi.approval_id is not null and btrim(fi.approval_id) <> '' then 'A' else 'R' end
              else 'A'
            end as approve,
            case when fi.no_rekening is not null then 'INDIVIDUAL' else 'KOLEKTIF' end as flag_statusdata,
            coalesce(nullif(split_part(a.ckpn_id, '-', 2), ''), 'M') as periode_laporan
          from fact_psak413_ckpn_final_detail a
          left join active_individual fi on a.no_rekening = fi.no_rekening
          where to_char(a.tgl_proses, 'YYYY-MM-DD') = $1

          union all

          select
            to_date($1, 'YYYY-MM-DD') as tanggal_laporan,
            fi.no_rekening as nomor_kontrak,
            null::varchar as kode_segment,
            null::text as stage,
            null::numeric as ultimate_ead,
            null::numeric as ead_secured,
            'I'::varchar as status,
            coalesce(fi.ecl_individual, 0)::numeric as ecl_individual,
            coalesce(fi.ecl_individual, 0)::numeric as ecl_final,
            coalesce(fi.ecl_individual, 0)::numeric as ecl_original,
            coalesce(fi.ecl_individual, 0)::numeric as ecl_finalsystem,
            case when fi.approval_id is not null and btrim(fi.approval_id) <> '' then 'A' else 'R' end as approve,
            'INDIVIDUAL'::varchar as flag_statusdata,
            'M'::varchar as periode_laporan
          from active_individual fi
          where not exists (
            select 1
            from fact_psak413_ckpn_final_detail d
            where d.no_rekening = fi.no_rekening
              and to_char(d.tgl_proses, 'YYYY-MM-DD') = $1
          )
          and (
            to_char(fi.tgl_penilaian, 'YYYY-MM-DD') = $1
            or exists (
              select 1
              from fact_psak413_ckpn_final_detail
              where to_char(tgl_proses, 'YYYY-MM-DD') = $1
            )
          )
        ),
        kredit_latest as (
          select distinct on (nomor_rekening)
            nomor_rekening,
            cif,
            nama_debitur,
            branch_code,
            kode_segment,
            dpd,
            bucket,
            stage,
            kode_valuta,
            plafon_amount,
            baki_debet,
            baki_debet_original_currency,
            eir,
            jenis_akad
          from kredit
          order by nomor_rekening, (to_char(tanggal_laporan, 'YYYY-MM-DD') = $1) desc, tanggal_laporan desc
        ),
        agunan_agg as (
          select
            nomor_rekening,
            sum(coalesce(nilai_agunan, 0)) as nilai_agunan
          from agunan
          group by nomor_rekening
        )
        select
          a.tanggal_laporan,
          a.nomor_kontrak,
          b.cif,
          b.nama_debitur,
          b.branch_code as kode_cabang,
          coalesce(a.kode_segment, b.kode_segment) as segment,
          coalesce(b.dpd, 0) as dpd,
          b.bucket::text as bucket,
          coalesce(a.stage, b.stage) as stage,
          b.kode_valuta as jenis_valuta,
          coalesce(b.plafon_amount, 0) as plafond,
          coalesce(a.ultimate_ead, b.baki_debet, 0) as outstanding,
          coalesce(b.baki_debet_original_currency, 0) as nilai_dalammata_uangasal,
          coalesce(ag.nilai_agunan, a.ead_secured, 0) as nilai_agunan,
          coalesce(b.eir, 0) as eir,
          a.status,
          a.ecl_individual,
          a.ecl_final,
          a.ecl_original,
          a.ecl_finalsystem,
          a.approve,
          a.flag_statusdata,
          a.periode_laporan
        from ckpn_base a
        inner join kredit_latest b on a.nomor_kontrak = b.nomor_rekening
        left join agunan_agg ag on a.nomor_kontrak = ag.nomor_rekening
        where 1=1
      `;

      const queryParams: any[] = [periodeStart];

      if (periodeLaporan && periodeLaporan !== 'ALL') {
        queryParams.push(periodeLaporan);
        query += ` and a.periode_laporan = $${queryParams.length}`;
      }
      if (segment && segment !== 'ALL') {
        queryParams.push(segment);
        query += ` and coalesce(a.kode_segment, b.kode_segment)::text = $${queryParams.length}`;
      }
      if (bucket && bucket !== 'ALL') {
        queryParams.push(bucket);
        query += ` and coalesce(b.bucket::text, '') ilike $${queryParams.length}`;
      }
      if (metodeCkpn && metodeCkpn !== 'ALL') {
        queryParams.push(metodeCkpn);
        query += ` and a.status = $${queryParams.length}`;
      }
      if (jenisAkad && jenisAkad !== 'ALL') {
        queryParams.push(jenisAkad);
        query += ` and b.jenis_akad = $${queryParams.length}`;
      }

      if (searchQuery) {
        queryParams.push(`%${searchQuery}%`);
        query += ` and (a.nomor_kontrak ilike $${queryParams.length} or b.cif ilike $${queryParams.length} or b.nama_debitur ilike $${queryParams.length})`;
      }

      query += ` order by a.status desc, a.nomor_kontrak asc limit 2000`;

      const qData = await pool.query(query, queryParams);

      data = qData.rows.map((r: any) => ({
        Nomor_Kontrak: r.nomor_kontrak ?? "",
        CIF: r.cif ?? "",
        Nama_Debitur: r.nama_debitur ?? "",
        Kode_Cabang: r.kode_cabang ?? "",
        Segment: r.segment ?? "",
        DPD: r.dpd ?? 0,
        Bucket: r.bucket ?? "",
        Stage: r.stage ?? "",
        Jenis_Valuta: r.jenis_valuta ?? "",
        Plafond: Number(r.plafond) || 0,
        Outstanding: Number(r.outstanding) || 0,
        Nilai_DalamMata_UangAsal: Number(r.nilai_dalammata_uangasal) || 0,
        Nilai_Agunan: Number(r.nilai_agunan) || 0,
        EIR: Number(r.eir) || 0,
        Status: r.status ?? "",
        ECL_Individual: Number(r.ecl_individual) || 0,
        ECL_Final: Number(r.ecl_final) || 0,
        ECL_Original: Number(r.ecl_original) || 0,
        ECL_FinalSystem: Number(r.ecl_finalsystem) || 0,
        Approve: r.approve ?? "R",
        Flag_StatusData: r.flag_statusdata ?? "",
        Periode_Laporan: r.periode_laporan ?? "",
      }));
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
