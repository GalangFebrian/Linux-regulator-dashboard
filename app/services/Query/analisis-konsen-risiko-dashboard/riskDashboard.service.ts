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
            a.*, 
            m.Nama_Segment, 
            SUM(ECL_Final) OVER (PARTITION BY Tanggal_Laporan) AS Total,
            ECL_Final / NULLIF(SUM(ECL_Final) OVER (PARTITION BY Tanggal_Laporan), 0) AS Persentase
        FROM (
            SELECT 
                Tanggal_Laporan,
                Segment,
                SUM(ISNULL(ECL_Final, 0)) AS ECL_Final 
            FROM CKPN_Final
            WHERE Tanggal_Laporan = (SELECT MAX(Tanggal_Laporan) FROM CKPN_Final)
            GROUP BY Segment, Tanggal_Laporan
        ) a
        LEFT JOIN CleanMapping m ON a.Segment = m.Kode_Segment
        ORDER BY a.Segment;
    `);
    return result.recordset;
}

export async function getDataSegmentTrend() {
    const pool = await getPool();
    const result = await pool.request().query(`
        WITH all_data AS (
            SELECT EOMONTH(Tanggal_Laporan) AS Periode, ISNULL(ECL_Final, 0) AS ECL, Segment FROM CKPN_Final
            UNION ALL
            SELECT EOMONTH(Tanggal_Laporan) AS Periode, ISNULL(ECL_Final, 0), Segment FROM iPSAK71_DMM..CKPN_Final
        ),
        ecl_calculated AS (
            SELECT 
                Periode, Segment, SUM(ECL) AS ECL,
                ROW_NUMBER() OVER (PARTITION BY Periode ORDER BY SUM(ECL) DESC) AS RN,
                SUM(SUM(ECL)) OVER (PARTITION BY Periode) AS Total_ECL_Bulan
            FROM all_data
            GROUP BY Periode, Segment
        ),
        date_range AS (
            SELECT MAX(Periode) AS MaxDate, DATEADD(MONTH, -3, MAX(Periode)) AS StartDate FROM ecl_calculated
        )

        SELECT 
            e.Periode,
            e.Segment,
            e.ECL,
            e.RN,
            CAST((e.ECL / NULLIF(e.Total_ECL_Bulan, 0)) * 100 AS DECIMAL(18,2)) AS Persentase,
            CASE 
                WHEN e.Periode = d.MaxDate AND ((e.ECL / NULLIF(e.Total_ECL_Bulan, 0)) * 100) >= t.threshold_val 
                THEN REPLACE(REPLACE(t.pesan_template, '{Segment}', e.Segment), '{Value}', CAST(CAST((e.ECL / NULLIF(e.Total_ECL_Bulan, 0)) * 100 AS DECIMAL(18,2)) AS VARCHAR))
                ELSE NULL 
            END AS Alert_Message
        FROM ecl_calculated e
        CROSS JOIN date_range d
        LEFT JOIN Master_Risk_Threshold t ON t.kategori = 'Segment_Concentration' AND t.is_active = 1
        WHERE e.Periode BETWEEN d.StartDate AND d.MaxDate
          AND e.RN <= 3
        ORDER BY e.Periode ASC, e.RN ASC;
    `);
    return result.recordset;
}

export async function getDataProductContribution() {
    const pool = await getPool();
    const result = await pool.request().query(`
        select 
            c.SANDI,
            SUBSTRING(c.KETERANGAN, 7, 255) as KETERANGAN,
            SUM(a.ECL_Final) as ECL,
            SUM(SUM(a.ECL_Final)) OVER() as Total_ECL,
            SUM(a.ECL_Final) / NULLIF(SUM(SUM(a.ECL_Final)) OVER(), 0) as Persentase
        from CKPN_Final a
        inner join iPSAK71..Kredit b on a.Nomor_Kontrak = b.Nomor_rekening
        inner join Ref_JenisAkad c on b.Jenis_Akad = c.SANDI
        where a.Tanggal_Laporan = (SELECT MAX(Tanggal_Laporan) FROM CKPN_Final)
        group by c.SANDI, c.KETERANGAN
        order by ECL desc;
    `);
    return result.recordset;
}

export async function getDataProductTrend() {
    const pool = await getPool();
    const result = await pool.request().query(`
        WITH data_current AS (
    SELECT 
        a.Tanggal_Laporan,
        c.SANDI,
        LTRIM(RTRIM(SUBSTRING(c.KETERANGAN, CHARINDEX('-', c.KETERANGAN) + 1, LEN(c.KETERANGAN)))) AS KETERANGAN,
        SUM(a.ECL_Final) AS ECL
    FROM CKPN_Final a
    INNER JOIN iPSAK71..Kredit b ON a.Nomor_Kontrak = b.Nomor_rekening
    INNER JOIN Ref_JenisAkad c ON b.Jenis_Akad = c.SANDI
    GROUP BY a.Tanggal_Laporan, c.SANDI, c.KETERANGAN
),

data_history AS (
    SELECT 
        a.Tanggal_Laporan,
        c.SANDI,
        LTRIM(RTRIM(SUBSTRING(c.KETERANGAN, CHARINDEX('-', c.KETERANGAN) + 1, LEN(c.KETERANGAN)))) AS KETERANGAN,
        SUM(a.ECL_Final) AS ECL
    FROM iPSAK71_DMM..CKPN_Final a 
    INNER JOIN iPSAK71..Kredit b ON a.Nomor_Kontrak = b.Nomor_rekening
    INNER JOIN Ref_JenisAkad c ON b.Jenis_Akad = c.SANDI
    GROUP BY a.Tanggal_Laporan, c.SANDI, c.KETERANGAN
),

combined AS (
    SELECT 
        Tanggal_Laporan,
        SANDI,
        KETERANGAN,
        SUM(ECL) AS Impact
    FROM (
        SELECT h.* FROM data_history h, Ref_CurrentDate x
        WHERE h.Tanggal_Laporan BETWEEN EOMONTH(DATEADD(m, -6, x.DateNow)) AND h.Tanggal_Laporan
        UNION ALL
        SELECT * FROM data_current
    ) t
    GROUP BY Tanggal_Laporan, SANDI, KETERANGAN
),

volatility_calc AS (
    SELECT 
        *,
        LAG(Impact) OVER (PARTITION BY SANDI ORDER BY Tanggal_Laporan) AS Impact_Prev,
        ((Impact - LAG(Impact) OVER (PARTITION BY SANDI ORDER BY Tanggal_Laporan)) 
        / NULLIF(LAG(Impact) OVER (PARTITION BY SANDI ORDER BY Tanggal_Laporan), 0)) * 100 AS Volatility_Pct
    FROM combined
)

SELECT 
    v.Tanggal_Laporan,
    v.SANDI,
    v.KETERANGAN,
    v.Impact,
    CAST(v.Volatility_Pct AS DECIMAL(18,2)) AS Volatilitas_Persen,
    CASE 
        WHEN v.Tanggal_Laporan = (SELECT MAX(Tanggal_Laporan) FROM combined) 
             AND v.Volatility_Pct >= t.threshold_val 
        THEN REPLACE(REPLACE(t.pesan_template, '{Product}', v.KETERANGAN), '{Value}', CAST(CAST(v.Volatility_Pct AS DECIMAL(18,2)) AS VARCHAR))
        ELSE NULL 
    END AS Alert_Message
FROM volatility_calc v
LEFT JOIN Master_Risk_Threshold t ON t.kategori = 'Product_Volatility' AND t.is_active = 1
ORDER BY v.Tanggal_Laporan ASC, v.SANDI ASC;
    `);
    return result.recordset;
}

export async function getDataTopBorrowers() {
    const pool = await getPool();
    const result = await pool.request().query(`
    DECLARE @CurrDate DATE, @PrevDate DATE;
    SELECT @CurrDate = MAX(Tanggal_Laporan) FROM  CKPN_Final;
    SET @PrevDate = DATEADD(MONTH, -1, @CurrDate);
            
    SELECT TOP 10
        a.Nomor_Kontrak as Nomor_Rekening,
        ISNULL(b.Nama_Debitur, c.Nama_Debitur) as Nama_Debitur,
        a.Segment,
        (ISNULL(a.Outstanding, 0)) as Remaining_Exposure,
        (ISNULL(a.ECL_Final, 0)) as ECL_Amount,
        (ISNULL(d.ECL_Final, 0)) as ECL_Amount_Last,
        a.Bucket as Bucket_Curr,
        d.Bucket as Bucket_Last,
        a.Stage as Stage_Curr,
        d.Stage as Stage_Last,
        REPLACE(
            REPLACE(
                REPLACE(t.pesan_template, '{Nama_Debitur}', ISNULL(b.Nama_Debitur, c.Nama_Debitur)), 
                '{Value}', FORMAT(t.threshold_val, 'N0')
            ),
            '{Segment}', a.Segment
        ) AS Alert_Message
    FROM CKPN_Final a
    left join iPSAK71_DMM..CKPN_Final d ON a.Nomor_Kontrak = d.Nomor_Kontrak AND d.Tanggal_Laporan = @PrevDate
    left join Kredit b ON a.Nomor_Kontrak = b.Nomor_rekening
    left join LC c ON a.Nomor_Kontrak = c.Nomor_rekening
    cross join Master_Risk_Threshold t
    WHERE a.Tanggal_Laporan = @CurrDate 
      and a.Bucket IN (3, 4) 
      and a.Outstanding >= t.threshold_val 
      and t.kategori = 'Stage_Alert'
      and t.is_active = 1
    ORDER BY Remaining_Exposure DESC, ECL_Amount DESC;`);

    console.log("Heat Map:", result.recordset);
    return result.recordset; // <-- ganti [0] jadi seluruh array
}