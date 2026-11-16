import { getPool } from "@/lib/db";

export async function getDataStrategicKPICard() {
    const pool = await getPool();
    const result = await pool.query(`
    with all_data as (
    -- data current
    select
        eomonth(tanggal_laporan) as periode,
        coalesce(ecl_final,0) as ecl,
        coalesce(outstanding,0) as outstanding,
        bucket,
        stage
    from ckpn_final

    union all

    -- data history
    select
        eomonth(tanggal_laporan) as periode,
        coalesce(ecl_final,0),
        coalesce(outstanding,0),
        bucket,
        stage
    from ipsak71_dmm..ckpn_final
),

agg as (
    select
        periode,

        -- total ecl
        sum(ecl) as total_ecl,

        -- npf ratio
        sum(case when bucket in (3,4,5) or stage='2'
                 then outstanding end)
        / nullif(sum(outstanding),0) as npf_ratio,

        -- coverage
        sum(ecl)
        / nullif(
            sum(case when bucket in (3,4,5) or stage='2'
                     then outstanding end),
            0
        ) as coverage

    from all_data
    group by periode
),

ranked as (
    select *,
           row_number() over (order by periode desc) as rn
    from agg
)

select
    -- ecl
    max(case when rn = 1 then total_ecl end) as current_ecl,
    max(case when rn = 2 then total_ecl end) as prev_ecl,

    -- npf
    max(case when rn = 1 then npf_ratio end) as current_npf,
    max(case when rn = 2 then npf_ratio end) as prev_npf,

    -- coverage
    max(case when rn = 1 then coverage end) as current_cov,
    max(case when rn = 2 then coverage end) as prev_cov
from ranked;
  `);
    return result.rows[0];
}

export async function getDataStrategicPD() {
  const pool = await getPool();
  const result = await pool.query(`
with filtered_pd as (
    select 
        upper(trim(notes)) as category,
        year(periode) as year,
        value
    from pd_yearly_mpdbobot
    where year(periode) in (year(getdate())-1, year(getdate()))
),
yearly_avg as (
    select
        category,
        year,
        round(avg(value) * 100, 4) as weighted_avg_pd_percent
    from filtered_pd
    group by category, year
)
select
    category,
    max(case when year = year(getdate())-1 then weighted_avg_pd_percent end) as prev_year,
    max(case when year = year(getdate()) then weighted_avg_pd_percent end) as current_year
from yearly_avg
group by category;
  `);
  return result.rows;
}

export async function getDataECLVSNPFGrowthComparison() {
    const pool = await getPool();
    const result = await pool.query(`
with all_data as (
    select
        eomonth(tanggal_laporan) as periode,
        coalesce(ecl_final,0) as ecl,
        coalesce(outstanding,0) as outstanding,
        bucket,
        stage
    from ckpn_final

    union all

    select
        eomonth(tanggal_laporan) as periode,
        coalesce(ecl_final,0),
        coalesce(outstanding,0),
        bucket,
        stage
    from ipsak71_dmm..ckpn_final
),

agg as (
    select
        periode,
        sum(ecl) as total_ecl,
        sum(case when bucket in (3,4,5) or stage='2' then outstanding end) 
            / nullif(sum(outstanding),0) as npf_ratio
    from all_data
    group by periode
),

-- ambil hanya 6 bulan terakhir
last6 as (
    select *
    from agg
    where periode >= '2024-07-30'--dateadd(month, -5, eomonth(getdate()))  -- 5 bulan ke belakang + bulan sekarang
),

-- hitung growth dibanding bulan sebelumnya
series as (
    select 
        periode,
        total_ecl,
        npf_ratio,
        lag(total_ecl) over (order by periode) as prev_ecl,
        lag(npf_ratio) over (order by periode) as prev_npf
    from last6
)

select
    format(periode,'yyyy-MM') as period,
    total_ecl as eclamount,
    npf_ratio * 100 as npfamount,  -- convert ke persen
    case 
        when prev_ecl is null then 0
        else round((total_ecl - prev_ecl) * 100.0 / prev_ecl,2)
    end as eclgrowth,
    case
        when prev_npf is null then 0
        else round((npf_ratio - prev_npf) * 100.0 / prev_npf,2)
    end as npfgrowth
from series
order by periode;
`);
    return result.rows;
}

export async function getDataSectorialRiskHeatMap() {
    const pool = await getPool();
    const result = await pool.query(`
select segment,
sum(coalesce(outstanding,0)) as outstanding,
sum(coalesce(ecl_final,0)) as ecl_amount,
sum(coalesce(ecl_final,0))/nullif(sum(coalesce(outstanding,0)),0) as ecl_ratio,
count(nomor_kontrak) as accounts,
case when (sum(coalesce(ecl_final,0))/nullif(sum(coalesce(outstanding,0)),0) > 0.05) then 'Critical'
when (sum(coalesce(ecl_final,0))/nullif(sum(coalesce(outstanding,0)),0) <= 0.04) then 'Medium'
when (sum(coalesce(ecl_final,0))/nullif(sum(coalesce(outstanding,0)),0) <= 0.05) then 'High'
else 'Low' end as risk_level --- logic risk level 
from ckpn_final a
group by segment;
`);
    return result.rows;
}