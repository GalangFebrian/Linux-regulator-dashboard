import { getPool } from "@/lib/db";
import crypto from "crypto";

export interface SicrContagionKpiData {
  eadStage1: number;
  eadStage2: number;
  totalPortfolio: number;
  totalContagion: number;
  totalS2Prev: number;
  s3LeakCount: number;
  migrationRate: number;
}

export interface SicrContagionTableItem {
  cif: string;
  namaNasabah: string;
  eadS2Asli: number;
  eadS1Tertular: number;
  eadS2Final: number;
  alasanTrigger: string;
}

export interface SicrContagionData {
  kpi: SicrContagionKpiData;
  tableData: SicrContagionTableItem[];
  auditSignature: string;
  namaBank: string;
}

export async function getSicrContagionData(periode: string, branch: string = "KONSOLIDASI NASIONAL"): Promise<SicrContagionData> {
  const defaultFallback: SicrContagionData = {
    kpi: {
      eadStage1: 0,
      eadStage2: 0,
      totalPortfolio: 0,
      totalContagion: 0,
      totalS2Prev: 0,
      s3LeakCount: 0,
      migrationRate: 0
    },
    tableData: [],
    auditSignature: "",
    namaBank: "PT MADANI INTELSYSDATA"
  };

  const pool = await getPool();
  let kpiData = defaultFallback.kpi;
  let s3LeakCount = 0;

  // Compute prev month safely using SQL CONVERT to ensure it's a string
  const dateRes = await pool.request().input('p', periode).query('SELECT CONVERT(varchar, DATEADD(month, -1, @p), 23) as prev');
  const periodeBulanLalu = dateRes.recordset[0].prev;

  try {
    const req = pool.request();
    req.input("PeriodeData", periode);
    req.input("PeriodeBulanLalu", periodeBulanLalu);

    const query = `
      ;WITH KreditBulanSekarang AS (
          SELECT *
          FROM Kredit ,
          Ref_CurrentDate x
          WHERE kondisi='00' and Tanggal_Laporan = @PeriodeData
      ),
      KreditBulanLalu AS (
          SELECT * 
          FROM iPSAK71_DMM..Kredit ,
          Ref_CurrentDate x
          WHERE kondisi='00' and Tanggal_Laporan = @PeriodeBulanLalu 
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
      a.Nomor_rekening
      ,CASE WHEN c.Nomor_rekening is not null THEN Baki_Debet ELSE 0 END AS EAD_S2_ASLI
      ,CASE WHEN c.Nomor_rekening is null THEN Baki_Debet ELSE 0 END AS EAD_S1_TERTULAR
      ,Baki_Debet as EAD_S2_FINAL
      from Kredit a
      inner join (select distinct CIF from Migrasi)b on a.CIF	= b.CIF
      left join Migrasi c on a.Nomor_rekening = c.Nomor_rekening
      where kondisi='00' and Tanggal_Laporan=@PeriodeData)
      , MIGRATION as (
      SELECT
      	SUM(CASE WHEN b.Nomor_rekening IS NULL and Stage='1' THEN Baki_Debet END) AS Stage1_Final,
          SUM(CASE WHEN Stage='2' THEN ISNULL(EAD_S2_ASLI,Baki_Debet) END) AS Stage2_Asli,
          SUM(EAD_S1_TERTULAR) AS Stage2_HasilContagion
      FROM Kredit a
      LEFT JOIN Hasil_AKhir b on a.Nomor_rekening = b.Nomor_rekening
      where kondisi='00' and Tanggal_Laporan=@PeriodeData)
      
      select 
      Stage1_Final + Stage2_HasilContagion as Stage1_Asli
      ,Stage2_HasilContagion as Contagion
      ,Stage1_Final
      ,Stage2_Asli
      ,Stage2_HasilContagion
      ,Stage2_Asli + Stage2_HasilContagion as Stage2_Final
      from MIGRATION
    `;

    const qData = await req.query(query);

    if (qData.recordset && qData.recordset.length > 0) {
      const row = qData.recordset[0];
      const s1Final = parseFloat(row.Stage1_Final) || 0;
      const s2Asli = parseFloat(row.Stage2_Asli) || 0;
      const s2Contagion = parseFloat(row.Stage2_HasilContagion) || 0;

      // Fetch Migration Rate using user's query
      let fetchedMigrationRate = 0;
      try {
        const migQuery = `
          ;WITH KreditBulanSekarang AS (
              SELECT COUNT(*) as KreditBulanSekarang
              FROM Kredit ,
              Ref_CurrentDate x
              WHERE Kondisi='00' and Stage='2' and Tanggal_Laporan = @PeriodeData
          ),
          KreditBulanLalu AS (
              SELECT COUNT(*) as KreditBulanLalu 
              FROM iPSAK71_DMM..Kredit ,
              Ref_CurrentDate x
              WHERE Kondisi='00' and Stage='2' and Tanggal_Laporan = @PeriodeBulanLalu
          )
          select (convert(float,(KreditBulanSekarang-KreditBulanLalu)) / NULLIF(KreditBulanLalu, 0)) * 100 as MigrationRate from KreditBulanSekarang,KreditBulanLalu
        `;
        const migData = await pool.request()
          .input("PeriodeData", periode)
          .input("PeriodeBulanLalu", periodeBulanLalu)
          .query(migQuery);
        if (migData.recordset && migData.recordset.length > 0) {
          fetchedMigrationRate = parseFloat(migData.recordset[0].MigrationRate) || 0;
        }
      } catch (err) {
        console.error("Migration rate query failed", err);
      }

      if (s1Final > 0 || s2Asli > 0) {
        kpiData = {
          eadStage1: s1Final,
          eadStage2: s2Asli + s2Contagion,
          totalPortfolio: s1Final + s2Asli + s2Contagion,
          totalContagion: s2Contagion,
          totalS2Prev: 0,
          s3LeakCount: 0,
          migrationRate: fetchedMigrationRate
        };
      }

    }

    if (s3LeakCount > 0) {
      console.warn("KOREKSI GAGAL: Terdeteksi CIF Stage 3. Modul Contagion ini eksklusif untuk Stage 1 dan Stage 2.");
    }
  } catch (kpiErr) {
    console.error("Failed to fetch KPI data, using fallback:", kpiErr);
  }

  const auditPayload = `SICR-${periode}-S1${kpiData.eadStage1}-S2${kpiData.eadStage2}-CONT${kpiData.totalContagion}`;
  const auditSignature = crypto.createHash('sha3-256').update(auditPayload).digest('hex').toUpperCase();

  const tableQuery = `
      ;WITH KreditBulanSekarang AS (
          SELECT *
          FROM Kredit ,
          Ref_CurrentDate x
          WHERE kondisi='00' and Tanggal_Laporan = @PeriodeData
      ),
      KreditBulanLalu AS (
          SELECT * 
          FROM iPSAK71_DMM..Kredit ,
          Ref_CurrentDate x
          WHERE kondisi='00' and Tanggal_Laporan = @PeriodeBulanLalu 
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
      left join Migrasi c on a.Nomor_rekening = c.Nomor_rekening
      where kondisi='00')
      SELECT 
          CIF,
          Nama_Debitur,
          SUM(EAD_S2_ASLI) AS EAD_S2_ASLI,
          SUM(EAD_S1_TERTULAR) AS EAD_S1_TERTULAR,
          SUM(EAD_S2_FINAL) AS EAD_S2_FINAL,
          STRING_AGG(ALASAN_TRIGER_SICR, ', ') AS ALASAN_TRIGER_SICR
      FROM 
          Hasil_AKhir
      GROUP BY 
          CIF, 
          Nama_Debitur
      ORDER BY CIF
    `;

  // Setup input for table query
  const tableReq = pool.request();
  tableReq.input("PeriodeData", periode);
  tableReq.input("PeriodeBulanLalu", periodeBulanLalu);

  let fetchedTableData: any[] = [];
  try {
    const tableRes = await tableReq.query(tableQuery);
    if (tableRes.recordset) {
      fetchedTableData = tableRes.recordset.map((r: any) => ({
        cif: r.CIF || "-",
        namaNasabah: r.Nama_Debitur || "-",
        eadS2Asli: parseFloat(r.EAD_S2_ASLI) || 0,
        eadS1Tertular: parseFloat(r.EAD_S1_TERTULAR) || 0,
        eadS2Final: parseFloat(r.EAD_S2_FINAL) || 0,
        alasanTrigger: r.ALASAN_TRIGER_SICR || "-"
      }));
    }
  } catch (tblErr) {
    console.error("Failed to fetch SICR Table Data with user query:", tblErr);
  }

    let namaBank = "PT MADANI INTELSYSDATA"; // Fallback
    try {
      const qBank = await pool.request().query(`select KETERANGAN from Ref_NamaBank`);
      if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
        namaBank = qBank.recordset[0].KETERANGAN;
      }
    } catch (e) {}

    return {
      kpi: kpiData,
      tableData: fetchedTableData,
      auditSignature,
      namaBank
    };
}
