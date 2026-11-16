import { getPool } from "@/lib/db";

export async function getDataSegmentContribution() {
    const pool = await getPool();
    const result = await pool.query(`
        with cleanmapping as (
    select
        kode_segment,
        string_agg(parameter_1, ', ') within group (order by parameter_1) as nama_segment
    from (
            select distinct kode_segment, parameter_1
            from ipsak71..mapping_segment_pd
        ) t
    group by kode_segment
)
select
    a.tanggal_laporan,
    a.segment,
    m.nama_segment,
    sum(coalesce(a.ecl_final, 0)) as ecl_final,
    sum(sum(coalesce(a.ecl_final, 0))) over (partition by a.tanggal_laporan) as total,
    cast((sum(coalesce(a.ecl_final, 0)) * 100.0) / 
        nullif(sum(sum(coalesce(a.ecl_final, 0))) over (partition by a.tanggal_laporan), 0) 
    as decimal(18,2)) as persentase
from dashboard_ckpn_final a
left join cleanmapping m on a.segment = m.kode_segment
where a.tanggal_laporan = (select max(tanggal_laporan) from dashboard_ckpn_final) -- wajib ada
group by a.tanggal_laporan, a.segment, m.nama_segment
order by a.segment;
    `);
    return result.rows;
}

export async function getDataSegmentTrend() {
    const pool = await getPool();
    const result = await pool.query(`
        with mapping_clean as (
    select
        kode_segment,
        string_agg(parameter_1, ', ') within group (order by parameter_1) as nama_segment
    from (
        select distinct kode_segment, parameter_1 from mapping_segment_pd
    ) a
    group by kode_segment
),
all_data as (
    select eomonth(tanggal_laporan) as periode, coalesce(ecl_final, 0) as ecl_final, segment from dashboard_ckpn_final
),
ecl_calculated as (
    select
        periode, segment, sum(ecl_final) as ecl_final,
        row_number() over (partition by periode order by sum(ecl_final) desc) as rn,
        sum(sum(ecl_final)) over (partition by periode) as total_ecl_bulan
    from all_data
    group by periode, segment
),
date_range as (
    select max(periode) as maxdate, dateadd(month, -3, max(periode)) as startdate from ecl_calculated
)

select
    e.periode,
    e.segment,
    m.nama_segment,
    e.ecl_final,
    e.rn,
    cast((e.ecl_final / nullif(e.total_ecl_bulan, 0)) * 100 as decimal(18,2)) as persentase,
    case
        when e.periode = d.maxdate and ((e.ecl_final / nullif(e.total_ecl_bulan, 0)) * 100) >= t.threshold_val
        then replace(
                replace(
                    replace(t.pesan_template, '{Segment}', cast(e.segment as varchar) + ' (' + m.nama_segment + ')'),
                    '{Segment}', e.segment
                ),
                '{Value}', cast(cast((e.ecl_final / nullif(e.total_ecl_bulan, 0)) * 100 as decimal(18,2)) as varchar)
             )
        else null
    end as alert_message
from ecl_calculated e
left join mapping_clean m on e.segment = m.kode_segment
cross join date_range d
left join master_risk_threshold t on t.kategori = 'Segment_Concentration' and t.is_active = 1
where e.periode between d.startdate and d.maxdate and e.rn <= 3
order by e.periode asc, e.rn asc;`);
    return result.rows;
}

export async function getDataProductContribution() {
    const pool = await getPool();
    const result = await pool.query(`
        select 
	a.jenis_akad,
	b.keterangan,
	sum(a.ecl_final) as ecl,
	sum(sum(a.ecl_final)) over() as total_ecl,
	cast((sum(a.ecl_final) * 100.0) / nullif(sum(sum(a.ecl_final)) over(), 0) as decimal(18,2)) as persentase
from dashboard_ckpn_final a
inner join ref_jenisakad b on a.jenis_akad = b.sandi
group by a.jenis_akad, b.keterangan
order by ecl desc;
    `);
    return result.rows;
}

export async function getDataProductTrend() {
    const pool = await getPool();
    const result = await pool.query(`
        with product_monthly as (
    select
        a.tanggal_laporan,
        a.jenis_akad as sandi,
        ltrim(rtrim(substring(c.keterangan, strpos(c.keterangan, '-') + 1, length(c.keterangan)))) as keterangan,
        sum(coalesce(a.ecl_final, 0)) as impact
    from dashboard_ckpn_final a
    inner join ref_jenisakad c on a.jenis_akad = c.sandi
    group by a.tanggal_laporan, a.jenis_akad, c.keterangan
),

volatility_calc as (
    select
        *,
        lag(impact) over (partition by sandi order by tanggal_laporan) as impact_prev,
        ((impact - lag(impact) over (partition by sandi order by tanggal_laporan))
        / nullif(lag(impact) over (partition by sandi order by tanggal_laporan), 0)) * 100.0 as volatility_pct
    from product_monthly
)

select
    v.tanggal_laporan,
    v.sandi,
    v.keterangan,
    v.impact,
    cast(v.volatility_pct as decimal(18,2)) as volatilitas_persen,
    case
        when v.tanggal_laporan = (select max(tanggal_laporan) from product_monthly)
             and v.volatility_pct >= t.threshold_val
        then replace(
                replace(t.pesan_template, '{Product}', v.keterangan),
                '{Value}', cast(cast(v.volatility_pct as decimal(18,2)) as varchar)
             )
        else null
    end as alert_message
from volatility_calc v
left join master_risk_threshold t on t.kategori = 'Product_Volatility' and t.is_active = 1
order by v.tanggal_laporan asc, v.sandi asc;;
    `);
    return result.rows;
}

export async function getDataTopBorrowers() {
    const pool = await getPool();
    const result = await pool.query(`
    declare @CurrDate date, @PrevDate date;
select @CurrDate = max(tanggal_laporan) from ckpn_final;
set @PrevDate = dateadd(month, -1, @CurrDate);

select top 10
    a.nomor_kontrak as nomor_rekening,
    coalesce(b.nama_debitur, d.nama_debitur) as nama_debitur,
    a.segment,
    coalesce(a.outstanding, 0) as remaining_exposure,
    coalesce(a.ecl_final, 0) as ecl_amount,
    coalesce(d.ecl_final, 0) as ecl_amount_last,
    a.bucket as bucket_curr,
    d.bucket as bucket_last,
    a.stage as stage_curr,
    d.stage as stage_last,
	replace(t.pesan_template, '{Value}', format(t.threshold_val, 'N0')) as alert_message
from ckpn_final a
left join dashboard_ckpn_final d on a.nomor_kontrak = d.nomor_kontrak and d.tanggal_laporan = @PrevDate
left join kredit b on a.nomor_kontrak = b.nomor_rekening
, (select * from master_risk_threshold where kategori='Stage_Alert') t
where a.tanggal_laporan = @CurrDate and a.bucket in (3, 4) and a.outstanding >= t.threshold_val
order by a.outstanding desc, a.ecl_final desc;`);

    console.log("Heat Map:", result.rows);
    return result.rows; // <-- ganti [0] jadi seluruh array
}