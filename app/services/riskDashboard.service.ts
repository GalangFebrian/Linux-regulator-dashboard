import { getPool } from "@/lib/db";

export async function getDataKPICard() {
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

export async function getDataECLNPFTrend() {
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
                eomonth(tanggal_laporan),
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
                sum(case when bucket in (3,4,5) or stage='2'
                        then outstanding end)
                 as npf_amount
            from all_data
            group by periode
        ),

        ranked as (
            select *,
                row_number() over (order by periode desc) as rn
            from agg
        )

        select
            format(periode,'yyyy-MM') as month,
            total_ecl,
            npf_amount
        from ranked
        where rn <= 6
        order by month;
    `);

    return result.rows; // <-- ganti [0] jadi seluruh array
}

export async function getDataStagingMigration() {
    const pool = await getPool();
    const result = await pool.query(`
        with stages as (
    -- list semua stage yang ingin dibandingkan
    select '1' as stage
    union all
    select '2' as stage
),

current_data as (
    select
        eomonth(tanggal_laporan) as periode,
        stage,
        sum(coalesce(ecl_final,0)) as total_ecl,
        sum(coalesce(outstanding,0)) as total_outstanding
    from ckpn_final
    where stage in ('1','2')
    group by eomonth(tanggal_laporan), stage
),

history_data as (
    select
        eomonth(tanggal_laporan) as periode,
        stage,
        sum(coalesce(ecl_final,0)) as total_ecl,
        sum(coalesce(outstanding,0)) as total_outstanding
    from ipsak71_dmm..ckpn_final
    where stage in ('1','2')
    group by eomonth(tanggal_laporan), stage
),

latest_current as (
    -- ambil bulan terakhir current
    select *
    from current_data
    where periode = (select max(periode) from current_data)
),

latest_history as (
    -- ambil bulan terakhir history per stage
    select h.*
    from history_data h
    inner join (
        select stage, max(periode) as periode
        from history_data
        group by stage
    ) mh on h.stage = mh.stage and h.periode = mh.periode
)

-- gabungkan stages agar selalu tampil stage 1 & 2
select
    s.stage,
    coalesce(c.total_ecl,0) as ecl_current,
    coalesce(h.total_ecl,0) as ecl_previous,
    coalesce(c.total_ecl,0) - coalesce(h.total_ecl,0) as ecl_diff,
    case 
        when coalesce(h.total_ecl,0) = 0 then null
        else round((coalesce(c.total_ecl,0) - h.total_ecl) * 100.0 / h.total_ecl, 2)
    end as ecl_diff_percent
from stages s
left join latest_current c on s.stage = c.stage
left join latest_history h on s.stage = h.stage
order by s.stage;

    `);

    return result.rows; // <-- ganti [0] jadi seluruh array
}

export async function getDataSectorialHeatMap() {
    const pool = await getPool();
    const result = await pool.query(`select sum(coalesce(ecl_final,0)) ecl_final,segment from ckpn_final a
group by segment`);

    return result.rows; // <-- ganti [0] jadi seluruh array
}

export async function getDataBucketDPD() {
    const pool = await getPool();
    const result = await pool.query(`
        select 
            bucket,
            sum(coalesce(outstanding,0)) as total_outstanding,
            sum(coalesce(ecl_final,0)) as total_ecl
        from ckpn_final
        group by bucket
        order by bucket
    `);

    console.log("Bucket DPD:", result.rows);
    return result.rows; // kembalikan seluruh array
}

export async function getDataTopBorrowers() {
    const pool = await getPool();
    const result = await pool.query(`select top 10
    coalesce(b.cif,c.cif) as debitur,
    a.segment,
    sum(coalesce(outstanding,0)) as outstanding,
    max(a.dpd) as dpd,
    sum(coalesce(ecl_final,0)) as ecl_amount,
    max(a.bucket) as bucket, 
    max(a.stage) as stage
    from ckpn_final a
    left join kredit b on a.nomor_kontrak = b.nomor_rekening
    left join lc c on a.nomor_kontrak = c.nomor_rekening
    group by coalesce(b.cif,c.cif),segment
    order by ecl_amount desc, outstanding desc`);

    console.log("Heat Map:", result.rows);
    return result.rows; // <-- ganti [0] jadi seluruh array
}

export async function getDataSlik() {
    const pool = await getPool();
    const result = await pool.query(`declare @curr_date date = '2024-12-31';
declare @prev_date date = eomonth(dateadd(month, -1, @curr_date));

with curr as (
    select 
        no_rekening_lbut as kontrak,
        ecl_final
    from ckpn_final
    where tanggal_laporan = @curr_date
),
prev as (
    select 
        no_rekening_lbut as kontrak,
        ecl_final
    from ipsak71_dmm..ckpn_final
    where tanggal_laporan = @prev_date
),

gabung as (
    select
        coalesce(c.kontrak, p.kontrak) as kontrak,
        p.ecl_final as ecl_prev,
        c.ecl_final as ecl_curr
    from curr c
    full join prev p 
        on c.kontrak = p.kontrak
)

select
    kategori,
    count(*) as jumlah_kontrak,
    sum(coalesce(ecl_curr,0)) as total_ecl_current,
    sum(coalesce(ecl_prev,0)) as total_ecl_prev,
    sum(coalesce(ecl_curr,0) - coalesce(ecl_prev,0)) as perubahan_ecl
from (
    select *,
        case
            when ecl_prev is not null and ecl_curr is null then 'Debitur Lunas'
            when ecl_prev is null and ecl_curr is not null then 'Debitur Baru'
            when ecl_curr > ecl_prev then 'Pembentukan'
            when ecl_curr < ecl_prev then 'Pemulihan'
            else 'Tetap'
        end as kategori
    from gabung
) x
group by kategori
order by kategori;
`);
    return result.rows; // <-- ganti [0] jadi seluruh array
}

export async function getDataCurrenDate() {
    const pool = await getPool();
    const result = await pool.query(`
select * from ipsak71..ref_currentdate
  `);
    return result.rows[0];
}

type Filter = {
    periode?: string | null;
    kategori?: string | null;
};

export async function getDataCKPNExportExcel(filter: Filter) {
    const pool = await getPool();

    const currDate = filter.periode ?? "2024-12-31";
    const kategori = filter.kategori ?? "ALL";

    const query = `
with basedate as (
    select
        cast($1 as date) as curr_date,
        (date_trunc('month', cast($1 as date)) - interval '1 day')::date as prev_date
),
curr as (
    select a.no_rekening_lbut as kontrak, a.ecl_final
    from ckpn_final a
    cross join basedate b
    where a.tanggal_laporan = b.curr_date
),
prev as (
    select a.no_rekening_lbut as kontrak, a.ecl_final
    from ckpn_final a
    cross join basedate b
    where a.tanggal_laporan = b.prev_date
),
gabung as (
    select
        coalesce(c.kontrak, p.kontrak) as kontrak,
        p.ecl_final as ecl_prev,
        c.ecl_final as ecl_curr
    from curr c
    full join prev p on c.kontrak = p.kontrak
)
select
    kategori,
    count(*) as jumlah_kontrak,
    sum(coalesce(ecl_curr, 0)) as total_ecl_current,
    sum(coalesce(ecl_prev, 0)) as total_ecl_prev,
    sum(coalesce(ecl_curr, 0) - coalesce(ecl_prev, 0)) as perubahan_ecl
from (
    select *,
        case
            when ecl_prev is not null and ecl_curr is null then 'Debitur Lunas'
            when ecl_prev is null and ecl_curr is not null then 'Debitur Baru'
            when ecl_curr > ecl_prev then 'Pembentukan'
            when ecl_curr < ecl_prev then 'Pemulihan'
            else 'Tetap'
        end as kategori
    from gabung
) x
where ($2 = 'ALL' or kategori = $2)
group by kategori
order by kategori
`;
    const result = await pool.query(query, [currDate, kategori]);
    console.log("CKPN RESULT:", result.rows);
    console.log("PARAM:", kategori);

    return result.rows;
}