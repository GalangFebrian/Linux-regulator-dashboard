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
    const qTheme = await pool.query(`
      select 
        id, theme_name, is_active, color_bg_header, color_text_primary, 
        color_text_muted, color_bg_box, color_border, color_accent, updated_at
      from ref_dashboard_theme 
      where is_active = true
    `);
    if (qTheme.rows.length > 0) {
      theme = qTheme.rows[0];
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
      stage1_asli,
      contagion,
      stage1_final,
      stage2_asli,
      stage2_hasilcontagion,
      stage2_final
      from dashboard_ead_kpi_sicr_contagion_stagingreport where tanggal_laporan=@PeriodeData
    `;

    const qData = await req.query(query);

    if (qData.rows && qData.rows.length > 0) {
      const row = qData.rows[0];
      const s1Final = parseFloat(row.Stage1_Final) || 0;
      const s2Asli = parseFloat(row.Stage2_Asli) || 0;
      const s2Contagion = parseFloat(row.Stage2_HasilContagion) || 0;

      // Fetch Migration Rate using user's query
      let fetchedMigrationRate = 0;
      try {
        const migQuery = `
          select
          distinct
          migrationrate
          from dashboard_ead_kpi_sicr_contagion_stagingreport where tanggal_laporan=@PeriodeData
        `;
        const migData = await pool.request()
          .input("PeriodeData", periode)
          .query(migQuery);
        if (migData.rows && migData.rows.length > 0) {
          fetchedMigrationRate = parseFloat(migData.rows[0].MigrationRate) || 0;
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
      cif,
      nama_debitur,
      ead_s2_asli,
      ead_s1_tertular,
      ead_s2_final,
      alasan_triger_sicr
      from dashboard_ead_kpi_sicr_contagion_stagingreport where tanggal_laporan=@PeriodeData
    `;

  // Setup input for table query
  const tableReq = pool.request();
  tableReq.input("PeriodeData", periode);

  let fetchedTableData: any[] = [];
  try {
    const tableRes = await tableReq.query(tableQuery);
    if (tableRes.rows) {
      fetchedTableData = tableRes.rows.map((r: any) => ({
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
    const qBank = await pool.query(`select keterangan from ref_namabank`);
    if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
      namaBank = qBank.rows[0].KETERANGAN;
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
