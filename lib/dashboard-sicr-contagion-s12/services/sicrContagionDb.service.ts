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
  theme?: any;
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

  let theme = null;
  try {
    const qTheme = await pool.request().query(`
      select 
        id, theme_name, is_active, color_bg_header, color_text_primary, 
        color_text_muted, color_bg_box, color_border, color_accent, updated_at
      From Ref_Dashboard_Theme 
      where is_active = 1
    `);
    if (qTheme.recordset.length > 0) {
      theme = qTheme.recordset[0];
    }
  } catch (e) {
    console.error("Failed to fetch theme:", e);
  }

  let kpiData = defaultFallback.kpi;
  let s3LeakCount = 0;


  try {
    const req = pool.request();
    req.input("PeriodeData", periode);

    const query = `
      select 
      distinct
      Stage1_Asli,
      Contagion,
      Stage1_Final,
      Stage2_Asli,
      Stage2_HasilContagion,
      Stage2_Final
      from DashBoard_EAD_KPI_SICR_Contagion_StagingReport where Tanggal_Laporan=@PeriodeData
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
          select
          distinct
          MigrationRate
          from DashBoard_EAD_KPI_SICR_Contagion_StagingReport where Tanggal_Laporan=@PeriodeData
        `;
        const migData = await pool.request()
          .input("PeriodeData", periode)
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
      select
      CIF,
      Nama_Debitur,
      EAD_S2_ASLI,
      EAD_S1_TERTULAR,
      EAD_S2_FINAL,
      ALASAN_TRIGER_SICR
      from DashBoard_EAD_KPI_SICR_Contagion_StagingReport where Tanggal_Laporan=@PeriodeData
    `;

  // Setup input for table query
  const tableReq = pool.request();
  tableReq.input("PeriodeData", periode);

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
  } catch (e) { }

  return {
    kpi: kpiData,
    tableData: fetchedTableData,
    auditSignature,
    namaBank,
    theme
  };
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
