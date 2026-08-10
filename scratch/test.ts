import { getPool } from '../lib/db';

async function run() {
  try {
    const pool = await getPool();
    const periode = "2025-12-31";
    
    const tableQuery = `
      ;WITH KreditBulanSekarang AS (
          SELECT *
          FROM Kredit ,
          Ref_CurrentDate x
          WHERE Tanggal_Laporan = @PeriodeData
      ),
      KreditBulanLalu AS (
          SELECT * 
          FROM iPSAK71_DMM..Kredit ,
          Ref_CurrentDate x
          WHERE Tanggal_Laporan = @PeriodeBulanLalu 
      ), Migrasi as 
      (SELECT 
          A.CIF, 
          A.Nomor_rekening, 
          B.Stage AS Stage_BulanLalu, 
          A.Stage AS Stage_BulanSekarang
      FROM KreditBulanSekarang A
      INNER JOIN KreditBulanLalu B ON A.Nomor_rekening = B.Nomor_rekening
      WHERE B.Stage = 1 AND A.Stage = 2)
      ,Hasil_AKhir as (
      select
      a.CIF
      ,a.Nama_Debitur
      ,CASE WHEN c.Nomor_rekening is not null THEN Baki_Debet ELSE 0 END AS EAD_S2_ASLI
      ,CASE WHEN c.Nomor_rekening is null THEN Baki_Debet ELSE 0 END AS EAD_S1_TERTULAR
      ,Baki_Debet as EAD_S2_FINAL
      ,CASE WHEN c.Nomor_rekening is not null THEN (Case WHEN a.Keterangan_SICR is not null and a.DPD is not null THEN CONCAT(a.Keterangan_SICR,', Tunggakan ',a.DPD,' Hari')
          WHEN a.Keterangan_SICR is not null and a.DPD is null THEN a.Keterangan_SICR
          WHEN a.Keterangan_SICR is null and a.DPD is not null THEN CONCAT('Tunggakan ',a.DPD,' Hari')
          END) END AS ALASAN_TRIGER_SICR
      from Kredit a
      inner join (select distinct CIF from Migrasi)b on a.CIF	= b.CIF
      left join Migrasi c on a.Nomor_rekening = c.Nomor_rekening)
      
      SELECT * FROM Hasil_AKhir ORDER BY EAD_S2_FINAL DESC
    `;

    const tableReq = pool.request();
    tableReq.input("PeriodeData", periode);
    
    const dateRes = await pool.request().input('p', periode).query('SELECT CONVERT(varchar, DATEADD(month, -1, @p), 23) as prev');
    const periodeBulanLalu = dateRes.recordset[0].prev;
    console.log("PeriodeBulanLalu:", periodeBulanLalu);
    tableReq.input("PeriodeBulanLalu", periodeBulanLalu);

    const tableRes = await tableReq.query(tableQuery);
    console.log("Rows fetched:", tableRes.recordset.length);
  } catch (e: any) {
    console.error("ERROR:", e.message);
  } finally {
    process.exit();
  }
}
run();
