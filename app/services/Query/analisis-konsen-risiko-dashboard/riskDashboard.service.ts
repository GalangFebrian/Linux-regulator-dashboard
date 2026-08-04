import { getPool } from "@/lib/db";

export async function getDataSegmentContribution() {
    const pool = await getPool();
    const result = await pool.request().query(`
        WITH CleanMapping AS (
    SELECT
        Kode_Segment,
        STRING_AGG(Parameter_1, ', ') WITHIN GROUP (ORDER BY Parameter_1) AS Nama_Segment
    FROM (
            SELECT DISTINCT Kode_Segment, Parameter_1
            FROM iPSAK71..Mapping_Segment_PD
        ) t
    GROUP BY Kode_Segment
)
SELECT
    a.Tanggal_Laporan,
    a.Segment,
    m.Nama_Segment,
    SUM(ISNULL(a.ECL_Final, 0)) AS ECL_Final,
    SUM(SUM(ISNULL(a.ECL_Final, 0))) OVER (PARTITION BY a.Tanggal_Laporan) AS Total,
    CAST((SUM(ISNULL(a.ECL_Final, 0)) * 100.0) / 
        NULLIF(SUM(SUM(ISNULL(a.ECL_Final, 0))) OVER (PARTITION BY a.Tanggal_Laporan), 0) 
    AS DECIMAL(18,2)) AS Persentase
FROM Dashboard_CKPN_Final a
LEFT JOIN CleanMapping m ON a.Segment = m.Kode_Segment
WHERE a.Tanggal_Laporan = (SELECT MAX(Tanggal_Laporan) FROM Dashboard_CKPN_Final) -- WAJIB ADA
GROUP BY a.Tanggal_Laporan, a.Segment, m.Nama_Segment
ORDER BY a.Segment;
    `);
    return result.recordset;
}

export async function getDataSegmentTrend() {
    const pool = await getPool();
    const result = await pool.request().query(`
        WITH Mapping_Clean AS (
    SELECT
        Kode_Segment,
        STRING_AGG(Parameter_1, ', ') WITHIN GROUP (ORDER BY Parameter_1) AS Nama_Segment
    FROM (
        SELECT DISTINCT Kode_Segment, Parameter_1 FROM Mapping_Segment_PD
    ) a
    GROUP BY Kode_Segment
),
all_data AS (
    SELECT EOMONTH(Tanggal_Laporan) AS Periode, ISNULL(ECL_Final, 0) AS ECL_Final, Segment FROM Dashboard_CKPN_Final
),
ecl_calculated AS (
    SELECT
        Periode, Segment, SUM(ECL_Final) AS ECL_Final,
        ROW_NUMBER() OVER (PARTITION BY Periode ORDER BY SUM(ECL_Final) DESC) AS RN,
        SUM(SUM(ECL_Final)) OVER (PARTITION BY Periode) AS Total_ECL_Bulan
    FROM all_data
    GROUP BY Periode, Segment
),
date_range AS (
    SELECT MAX(Periode) AS MaxDate, DATEADD(MONTH, -3, MAX(Periode)) AS StartDate FROM ecl_calculated
)

SELECT
    e.Periode,
    e.Segment,
    m.Nama_Segment,
    e.ECL_Final,
    e.RN,
    CAST((e.ECL_Final / NULLIF(e.Total_ECL_Bulan, 0)) * 100 AS DECIMAL(18,2)) AS Persentase,
    CASE
        WHEN e.Periode = d.MaxDate AND ((e.ECL_Final / NULLIF(e.Total_ECL_Bulan, 0)) * 100) >= t.threshold_val
        THEN REPLACE(
                REPLACE(
                    REPLACE(t.pesan_template, '{Segment}', CAST(e.Segment AS VARCHAR) + ' (' + m.Nama_Segment + ')'),
                    '{Segment}', e.Segment
                ),
                '{Value}', CAST(CAST((e.ECL_Final / NULLIF(e.Total_ECL_Bulan, 0)) * 100 AS DECIMAL(18,2)) AS VARCHAR)
             )
        ELSE NULL
    END AS Alert_Message
FROM ecl_calculated e
LEFT JOIN Mapping_Clean m ON e.Segment = m.Kode_Segment
CROSS JOIN date_range d
LEFT JOIN Master_Risk_Threshold t ON t.kategori = 'Segment_Concentration' AND t.is_active = 1
WHERE e.Periode BETWEEN d.StartDate AND d.MaxDate AND e.RN <= 3
ORDER BY e.Periode ASC, e.RN ASC;`);
    return result.recordset;
}

export async function getDataProductContribution() {
    const pool = await getPool();
    const result = await pool.request().query(`
        select 
	a.Jenis_Akad,
	b.KETERANGAN,
	SUM(a.ECL_Final) as ECL,
	SUM(SUM(a.ECL_Final)) OVER() as Total_ECL,
	CAST((SUM(a.ECL_Final) * 100.0) / NULLIF(SUM(SUM(a.ECL_Final)) OVER(), 0) AS DECIMAL(18,2)) as Persentase
from Dashboard_CKPN_Final a
inner join Ref_JenisAkad b on a.Jenis_Akad = b.SANDI
group by a.Jenis_Akad, b.KETERANGAN
order by ECL desc;
    `);
    return result.recordset;
}

export async function getDataProductTrend() {
    const pool = await getPool();
    const result = await pool.request().query(`
        WITH product_monthly AS (
    SELECT
        a.Tanggal_Laporan,
        a.Jenis_Akad AS SANDI,
        LTRIM(RTRIM(SUBSTRING(c.KETERANGAN, CHARINDEX('-', c.KETERANGAN) + 1, LEN(c.KETERANGAN)))) AS KETERANGAN,
        SUM(ISNULL(a.ECL_Final, 0)) AS Impact
    FROM Dashboard_CKPN_Final a
    INNER JOIN Ref_JenisAkad c ON a.Jenis_Akad = c.SANDI
    GROUP BY a.Tanggal_Laporan, a.Jenis_Akad, c.KETERANGAN
),

volatility_calc AS (
    SELECT
        *,
        LAG(Impact) OVER (PARTITION BY SANDI ORDER BY Tanggal_Laporan) AS Impact_Prev,
        ((Impact - LAG(Impact) OVER (PARTITION BY SANDI ORDER BY Tanggal_Laporan))
        / NULLIF(LAG(Impact) OVER (PARTITION BY SANDI ORDER BY Tanggal_Laporan), 0)) * 100.0 AS Volatility_Pct
    FROM product_monthly
)

SELECT
    v.Tanggal_Laporan,
    v.SANDI,
    v.KETERANGAN,
    v.Impact,
    CAST(v.Volatility_Pct AS DECIMAL(18,2)) AS Volatilitas_Persen,
    CASE
        WHEN v.Tanggal_Laporan = (SELECT MAX(Tanggal_Laporan) FROM product_monthly)
             AND v.Volatility_Pct >= t.threshold_val
        THEN REPLACE(
                REPLACE(t.pesan_template, '{Product}', v.KETERANGAN),
                '{Value}', CAST(CAST(v.Volatility_Pct AS DECIMAL(18,2)) AS VARCHAR)
             )
        ELSE NULL
    END AS Alert_Message
FROM volatility_calc v
LEFT JOIN Master_Risk_Threshold t ON t.kategori = 'Product_Volatility' AND t.is_active = 1
ORDER BY v.Tanggal_Laporan ASC, v.SANDI ASC;;
    `);
    return result.recordset;
}

export async function getDataTopBorrowers() {
    const pool = await getPool();
    const result = await pool.request().query(`
    DECLARE @CurrDate DATE, @PrevDate DATE;
SELECT @CurrDate = MAX(Tanggal_Laporan) FROM CKPN_Final;
SET @PrevDate = DATEADD(MONTH, -1, @CurrDate);

SELECT TOP 10
    a.Nomor_Kontrak as Nomor_Rekening,
    ISNULL(b.Nama_Debitur, d.Nama_Debitur) as Nama_Debitur,
    a.Segment,
    ISNULL(a.Outstanding, 0) as Remaining_Exposure,
    ISNULL(a.ECL_Final, 0) as ECL_Amount,
    ISNULL(d.ECL_Final, 0) as ECL_Amount_Last,
    a.Bucket as Bucket_Curr,
    d.Bucket as Bucket_Last,
    a.Stage as Stage_Curr,
    d.Stage as Stage_Last,
	REPLACE(t.pesan_template, '{Value}', FORMAT(t.threshold_val, 'N0')) AS Alert_Message
FROM CKPN_Final a
left join Dashboard_CKPN_Final d ON a.Nomor_Kontrak = d.Nomor_Kontrak and d.Tanggal_Laporan = @PrevDate
left join Kredit b ON a.Nomor_Kontrak = b.Nomor_rekening
, (select * from Master_Risk_Threshold where kategori='Stage_Alert') t
WHERE a.Tanggal_Laporan = @CurrDate and a.Bucket in (3, 4) and a.Outstanding >= t.threshold_val
ORDER BY a.Outstanding DESC, a.ECL_Final DESC;`);

    console.log("Heat Map:", result.recordset);
    return result.recordset; // <-- ganti [0] jadi seluruh array
}