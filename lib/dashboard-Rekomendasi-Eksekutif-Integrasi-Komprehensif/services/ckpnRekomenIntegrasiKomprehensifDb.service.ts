import { getPool } from "@/lib/db";
import { DashboardCKPNRekomenIntegrasiKomprehensifData } from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/types/ckpnRekomenIntegrasiKomprehensif";

export async function getCKPNRekomenIntegrasiKomprehensifData(params?: { periode?: string; segmen?: string; akad?: string }): Promise<DashboardCKPNRekomenIntegrasiKomprehensifData> {
  let namaBank = "PT. BANK JABAR BANTEN SYARIAH"; // Default
  let posisiData = "2025-12-31"; // Default
  let listSegmen: { id: string, name: string }[] = [];
  let listAkad: { id: string, name: string }[] = [];

  // Filters Setup
  let activePeriode = params?.periode || posisiData;
  let activeSegmen = params?.segmen || 'ALL SEGMEN';
  let activeAkad = params?.akad || 'ALL AKAD';

  let stage1Count = 0;
  let stage2Count = 0;

  // Variables for Section 1 Summary
  let totalCkpn = 0;
  let totalUltimateEad = 0;
  let expectedLossCoverageRatio = 0;
  let averagePd = 0;
  let projectedAvgLgd = 0;
  let sicrContagionImpact = 0;

  // Variables for Section 2 & 3
  const scatterData: any[] = [];
  const cifDetails: any[] = [];
  const akadMap: Record<string, number> = {};

  let theme = null;
  try {
    const pool = await getPool();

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

    // Fetch Bank Name
    const qBank = await pool.request().query(`select top 1 KETERANGAN from Ref_NamaBank`);
    if (qBank.recordset.length > 0) {
      namaBank = qBank.recordset[0].KETERANGAN;
    }

    // Fetch Posisi Data
    const qPosisi = await pool.request().query(`select EOMONTH(DATEADD(m,-1,DateNow)) as DateNow from Ref_CurrentDate`);
    if (qPosisi.recordset.length > 0 && qPosisi.recordset[0].DateNow) {
      posisiData = new Date(qPosisi.recordset[0].DateNow).toISOString().split('T')[0];
      activePeriode = params?.periode || posisiData;
    }

    // Fetch Segment
    const qSegmen = await pool.request().query(`select id, Name from segment where KodeForm='ECL'`);
    if (qSegmen.recordset.length > 0) {
      listSegmen = qSegmen.recordset.map((row: any) => ({ id: String(row.id), name: row.Name }));
    }

    // Fetch Jenis Akad
    const qAkad = await pool.request().query(`select SANDI, KETERANGAN from Ref_JenisAkad where KODEFORM='Kredit'`);
    if (qAkad.recordset.length > 0) {
      listAkad = qAkad.recordset.map((row: any) => ({ id: String(row.SANDI), name: row.KETERANGAN }));
    }

    // Fetch Stage Data (Donut Chart)

    let stageQuery = `
      select
      SUM(ISNULL(Case WHEN Stage='1' THEN ECL_Final END,0)) AS Stage1
      ,SUM(ISNULL(Case WHEN Stage='2' THEN ECL_Final END,0)) AS Stage2
      from CKPN_Final 
      where Tanggal_Laporan=@PeriodeData 
    `;

    if (activeSegmen !== 'ALL SEGMEN') stageQuery += ` and Segment=@segmen`;
    if (activeAkad !== 'ALL AKAD') stageQuery += ` and Jenis_Akad=@Akad`;

    const qStage = await pool.request()
      .input('PeriodeData', activePeriode)
      .input('Akad', activeAkad)
      .input('segmen', activeSegmen)
      .query(stageQuery);

    if (qStage.recordset.length > 0) {
      stage1Count = qStage.recordset[0].Stage1 || 0;
      stage2Count = qStage.recordset[0].Stage2 || 0;
    }

    // Fetch Executive Summary Data
    let summaryQuery = `
      ;WITH BaseDate AS (
          SELECT 
              EOMONTH(DATEADD(m, -1, datenow)) AS Tgl_Sekarang,
              EOMONTH(DATEADD(m, -2, datenow)) AS Tgl_Lalu
          FROM Ref_CurrentDate
      ),
      KreditBulanSekarang AS (
          SELECT A.* 
          FROM Kredit A 
          CROSS JOIN BaseDate B 
          WHERE A.kondisi = '00' AND A.Tanggal_Laporan = B.Tgl_Sekarang
          ${activeSegmen !== 'ALL SEGMEN' ? "AND A.Kode_Segment = @segmen" : ""}
          ${activeAkad !== 'ALL AKAD' ? "AND A.Jenis_Akad = @Akad" : ""}
      ),
      KreditBulanLalu AS (
          SELECT A.* 
          FROM iPSAK71_DMM..Kredit A 
          CROSS JOIN BaseDate B 
          WHERE A.kondisi = '00' AND A.Tanggal_Laporan = B.Tgl_Lalu
      ),
      Migrasi AS (
          SELECT 
              A.CIF, 
              A.Nomor_rekening, 
              B.Stage AS Stage_BulanLalu, 
              A.Stage AS Stage_BulanSekarang,
              A.Kode_Segment,
              A.Jenis_Akad
          FROM KreditBulanSekarang A
          INNER JOIN KreditBulanLalu B ON A.Nomor_rekening = B.Nomor_rekening
          WHERE B.Stage = '1' AND A.Stage = '2'
      ),
      Hasil_AKhir AS (
          SELECT 
              a.Nomor_rekening,
              a.CIF,
              a.Nama_Debitur,
              a.Kode_Segment,
              a.Jenis_Akad,
              CASE WHEN c.Nomor_rekening IS NOT NULL THEN a.Baki_Debet ELSE 0 END AS EAD_S2_ASLI,
              CASE WHEN c.Nomor_rekening IS NULL THEN a.Baki_Debet ELSE 0 END AS EAD_S1_TERTULAR,
              a.Baki_Debet AS EAD_S2_FINAL,
              CASE WHEN c.Nomor_rekening IS NOT NULL THEN 
                  (CASE 
                      WHEN a.Keterangan_SICR IS NOT NULL AND a.DPD IS NOT NULL THEN CONCAT(a.Keterangan_SICR, ', Tunggakan ', a.DPD, ' Hari')
                      WHEN a.Keterangan_SICR IS NOT NULL AND a.DPD IS NULL THEN a.Keterangan_SICR
                      WHEN a.Keterangan_SICR IS NULL AND a.DPD IS NOT NULL THEN CONCAT('Tunggakan ', a.DPD, ' Hari')
                  END) 
              END AS ALASAN_TRIGER_SICR
          FROM KreditBulanSekarang a
          INNER JOIN (SELECT DISTINCT CIF FROM Migrasi) b ON a.CIF = b.CIF
          LEFT JOIN Migrasi c ON a.Nomor_rekening = c.Nomor_rekening
      ),
      Contagionn as (
          SELECT 
              Kode_Segment,
              Jenis_Akad,
              SUM(EAD_S1_TERTULAR) AS EAD_S1_TERTULAR
          FROM Hasil_AKhir
          GROUP BY Kode_Segment, Jenis_Akad
      ),
      Detail As (
          select
          segment
          ,b.Jenis_Akad
          ,SUM(ISNULL(ECL_Final,0)) as Total_CKPN_Absolut
          ,SUM(ISNULL(Outstanding,0)) as Ultimate_EAD
          ,SUM(ISNULL(ECL_Final,0)) / NULLIF(SUM(ISNULL(Outstanding,0)),0) * 100 as Expected_Loss 
          ,(SUM(ECL_FinalSystem)/NULLIF(SUM(outstanding),0)/NULLIF(AVG(lgd),0)) * 100 as Average_PD
          ,AVG(LGD) * 100 AS LGD
          ,a.Tanggal_Laporan
          from CKPN_Final a
          left join Kredit b on a.Nomor_Kontrak = b.Nomor_rekening
          group by Segment,b.Jenis_Akad,a.Tanggal_Laporan
      ),
      Hasil_Akhir_Semua AS (
          select
          a.*
          ,b.EAD_S1_TERTULAR
          from Detail a
          inner join Contagionn b on a.Segment = b.Kode_Segment and a.Jenis_Akad = b.Jenis_Akad
      )
      select
      SUM(Total_CKPN_Absolut) AS Total_CKPN_Absolut
      ,SUM(Ultimate_EAD) AS Ultimate_EAD
      ,SUM(Expected_Loss) AS Expected_Loss
      ,SUM(Average_PD) AS Average_PD
      ,SUM(LGD) AS LGD
      ,SUM(EAD_S1_TERTULAR) AS EAD_S1_TERTULAR
      from Hasil_Akhir_Semua
      where Tanggal_Laporan=@PeriodeData 
      ${activeSegmen !== 'ALL SEGMEN' ? "and Segment=@segmen" : ""}
      ${activeAkad !== 'ALL AKAD' ? "and Jenis_Akad=@Akad" : ""}
    `;

    const qSummary = await pool.request()
      .input('PeriodeData', activePeriode)
      .input('Akad', activeAkad)
      .input('segmen', activeSegmen)
      .query(summaryQuery);

    if (qSummary.recordset.length > 0) {
      const row = qSummary.recordset[0];
      totalCkpn = row.Total_CKPN_Absolut || 0;
      totalUltimateEad = row.Ultimate_EAD || 0;
      expectedLossCoverageRatio = (row.Expected_Loss || 0) / 100;
      averagePd = (row.Average_PD || 0) / 100;
      projectedAvgLgd = (row.LGD || 0) / 100;
      sicrContagionImpact = row.EAD_S1_TERTULAR || 0;
    }

    // Fetch CIF Drill-Through Data (DPD > 90)
    let cifQuery = `
      select
      CIF
      ,Nama_Debitur
      ,Baki_Debet
      ,b.PD
      ,b.LGD
      ,ECL_Final
      ,CONCAT('Tunggakan ', a.DPD, ' Hari') as Alasan
      ,a.Jenis_Akad as akad
      from Kredit a
      inner join CKPN_Final b on a.Nomor_rekening = b.Nomor_Kontrak
      where a.DPD > 90 and a.Tanggal_Laporan=@PeriodeData 
    `;
    if (activeSegmen !== 'ALL SEGMEN') cifQuery += ` and a.Kode_Segment=@segmen`;
    if (activeAkad !== 'ALL AKAD') cifQuery += ` and a.Jenis_Akad=@Akad`;

    const qCif = await pool.request()
      .input('PeriodeData', activePeriode)
      .input('Akad', activeAkad)
      .input('segmen', activeSegmen)
      .query(cifQuery);

    qCif.recordset.forEach((row: any) => {
      const ckpn = row.ECL_Final || 0;
      const ead = row.Baki_Debet || 0;
      const pd = row.PD || 0;
      const lgd = row.LGD || 0;

      // Risk quadrant logic based on mock (adjust threshold as needed)
      const isDanger = pd > 0.10 && lgd > 0.50;
      const riskQuadrant = isDanger ? 'Kuadran Bahaya (PD>10%, LGD>50%)' : 'Aman / Standar';

      scatterData.push({
        cif: row.CIF,
        namaNasabah: row.Nama_Debitur,
        pd: pd,
        lgd: lgd,
        ultimateEad: ead,
        riskQuadrant: riskQuadrant
      });

      cifDetails.push({
        cif: row.CIF,
        namaNasabah: row.Nama_Debitur,
        ultimateEad: ead,
        pd: pd,
        lgd: lgd,
        ckpn: ckpn,
        alasanPindahS2: row.Alasan || 'N/A'
      });

      if (row.akad) {
        akadMap[row.akad] = (akadMap[row.akad] || 0) + ckpn;
      }
    });

  } catch (e) {
    console.error("Failed to fetch data from DB:", e);
  }

  const totalStageCount = stage1Count + stage2Count;
  const stageData = [
    {
      stage: 'Stage 1 (Lancar)',
      ckpn: stage1Count, // representing count based on user query
      percentage: totalStageCount > 0 ? (stage1Count / totalStageCount) * 100 : 0
    },
    {
      stage: 'Stage 2 (Default)',
      ckpn: stage2Count, // representing count based on user query
      percentage: totalStageCount > 0 ? (stage2Count / totalStageCount) * 100 : 0
    }
  ];

  const akadData = Object.keys(akadMap).map(akad => ({
    akad: akad,
    ckpn: akadMap[akad]
  }));

  // SICR Contagion Impact now comes from DB

  return {
    meta: {
      namaBank: namaBank,
      posisiData: posisiData,
      listSegmen: listSegmen,
      listAkad: listAkad,
      periode: activePeriode,
      segmen: activeSegmen,
      cabang: "ALL CABANG",
      jenisAkad: activeAkad
    },
    summary: {
      totalCkpn,
      totalUltimateEad,
      expectedLossCoverageRatio,
      averagePd,
      projectedAvgLgd,
      sicrContagionImpact
    },
    scatterData,
    stageData,
    akadData,
    cifDetails,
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
