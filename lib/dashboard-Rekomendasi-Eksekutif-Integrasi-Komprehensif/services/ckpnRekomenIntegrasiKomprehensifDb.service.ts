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

    // Fetch Bank Name
    const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
    if (qBank.rows.length > 0) {
      namaBank = qBank.rows[0].KETERANGAN;
    }

    // Fetch Posisi Data
    const qPosisi = await pool.query(`select (date_trunc('month', datenow))::date - 1 as datenow from ref_currentdate`);
    if (qPosisi.rows.length > 0 && qPosisi.rows[0].DateNow) {
      posisiData = new Date(qPosisi.rows[0].DateNow).toISOString().split('T')[0];
      activePeriode = params?.periode || posisiData;
    }

    // Fetch Segment
    const qSegmen = await pool.query(`select id, name from segment where kodeform='ECL'`);
    if (qSegmen.rows.length > 0) {
      listSegmen = qSegmen.rows.map((row: any) => ({ id: String(row.id), name: row.Name }));
    }

    // Fetch Jenis Akad
    const qAkad = await pool.query(`select sandi, keterangan from ref_jenisakad where kodeform='Kredit'`);
    if (qAkad.rows.length > 0) {
      listAkad = qAkad.rows.map((row: any) => ({ id: String(row.SANDI), name: row.KETERANGAN }));
    }

    // Fetch Stage Data (Donut Chart)

    let stageQuery = `
      select
      sum(coalesce(case when stage_psak='1' then total_nominal_ckpn end,0)) as stage1
      ,sum(coalesce(case when stage_psak='2' then total_nominal_ckpn end,0)) as stage2
      from fact_psak413_ckpn_final_detail 
      where tgl_proses=@PeriodeData 
    `;

    if (activeSegmen !== 'ALL SEGMEN') stageQuery += ` and Segment=@segmen`;
    if (activeAkad !== 'ALL AKAD') stageQuery += ` and Jenis_Akad=@Akad`;

    const qStage = await pool.request()
      .input('PeriodeData', activePeriode)
      .input('Akad', activeAkad)
      .input('segmen', activeSegmen)
      .query(stageQuery);

    if (qStage.rows.length > 0) {
      stage1Count = qStage.rows[0].Stage1 || 0;
      stage2Count = qStage.rows[0].Stage2 || 0;
    }

    // Fetch Executive Summary Data
    let summaryQuery =  `
      ;with basedate as (
          select 
              cast(@PeriodeData as date) as tgl_sekarang,
              eomonth(dateadd(m, -1, cast(@PeriodeData as date))) as tgl_lalu
      ),
      kreditbulansekarang as (
          select a.* 
          from kredit a 
          cross join basedate b 
          where a.kondisi = '00' and a.tanggal_laporan = b.tgl_sekarang
          ${activeSegmen !== 'ALL SEGMEN' ? "AND A.Kode_Segment = @segmen" : ""}
          ${activeAkad !== 'ALL AKAD' ? "AND A.Jenis_Akad = @Akad" : ""}
      ),
      kreditbulanlalu as (
          select a.* 
          from ipsak71_dmm..kredit a 
          cross join basedate b 
          where a.kondisi = '00' and a.tanggal_laporan = b.tgl_lalu
      ),
      migrasi as (
          select 
              a.cif, 
              a.nomor_rekening, 
              b.stage as stage_bulanlalu, 
              a.stage as stage_bulansekarang,
              a.kode_segment,
              a.jenis_akad
          from kreditbulansekarang a
          inner join kreditbulanlalu b on a.nomor_rekening = b.nomor_rekening
          where b.stage = '1' and a.stage = '2'
      ),
      hasil_akhir as (
          select 
              a.nomor_rekening,
              a.cif,
              a.nama_debitur,
              a.kode_segment,
              a.jenis_akad,
              case when c.nomor_rekening is not null then a.baki_debet else 0 end as ead_s2_asli,
              case when c.nomor_rekening is null then a.baki_debet else 0 end as ead_s1_tertular,
              a.baki_debet as ead_s2_final,
              case when c.nomor_rekening is not null then 
                  (case 
                      when a.keterangan_sicr is not null and a.dpd is not null then concat(a.keterangan_sicr, ', Tunggakan ', a.dpd, ' Hari')
                      when a.keterangan_sicr is not null and a.dpd is null then a.keterangan_sicr
                      when a.keterangan_sicr is null and a.dpd is not null then concat('Tunggakan ', a.dpd, ' Hari')
                  end) 
              end as alasan_triger_sicr
          from kreditbulansekarang a
          inner join (select distinct cif from migrasi) b on a.cif = b.cif
          left join migrasi c on a.nomor_rekening = c.nomor_rekening
      ),
      contagionn as (
          select 
              kode_segment,
              jenis_akad,
              sum(ead_s1_tertular) as ead_s1_tertular
          from hasil_akhir
          group by kode_segment, jenis_akad
      ),
      detail as (
          select
          a.kode_segment as segment
          ,b.jenis_akad
          ,sum(coalesce(total_nominal_ckpn,0)) as total_ckpn_absolut
          ,sum(coalesce(ultimate_ead,0)) as ultimate_ead
          ,sum(coalesce(total_nominal_ckpn,0)) / nullif(sum(coalesce(ultimate_ead,0)),0) * 100 as expected_loss 
          ,(sum(total_nominal_ckpn)/nullif(sum(ultimate_ead),0)/nullif(avg(lgd),0)) * 100 as average_pd
          ,avg(lgd) * 100 as lgd
          ,a.tgl_proses
          from fact_psak413_ckpn_final_detail a
          left join kredit b on a.no_rekening = b.nomor_rekening
		      left join lgd_calculation_to_ecl c on b.kode_segment = c.segmen
          group by a.kode_segment,b.jenis_akad,a.tgl_proses
      ),
      hasil_akhir_semua as (
          select
          a.*
          ,b.ead_s1_tertular
          from detail a
          inner join contagionn b on a.segment = b.kode_segment and a.jenis_akad = b.jenis_akad
      )
      select
      sum(total_ckpn_absolut) as total_ckpn_absolut
      ,sum(ultimate_ead) as ultimate_ead
      ,sum(expected_loss) as expected_loss
      ,sum(average_pd) as average_pd
      ,sum(lgd) as lgd
      ,sum(ead_s1_tertular) as ead_s1_tertular
      from hasil_akhir_semua
      where tgl_proses=@PeriodeData 
      ${activeSegmen !== 'ALL SEGMEN' ? "and segment=@segmen" : ""}
      ${activeAkad !== 'ALL AKAD' ? "and Jenis_Akad=@Akad" : ""}
    `;

    const qSummary = await pool.request()
      .input('PeriodeData', activePeriode)
      .input('Akad', activeAkad)
      .input('segmen', activeSegmen)
      .query(summaryQuery);

    if (qSummary.rows.length > 0) {
      const row = qSummary.rows[0];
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
      cif
      ,nama_debitur
      ,baki_debet
      ,b.final_pd_rate as pd
      ,c.lgd as lgd
      ,total_nominal_ckpn as ecl_final
      ,concat('Tunggakan ', a.dpd, ' Hari') as alasan
      ,a.jenis_akad as akad
      from kredit a
      inner join fact_psak413_ckpn_final_detail b on a.nomor_rekening = b.no_rekening
	    left join lgd_calculation_to_ecl c on b.kode_segment = c.segmen
      where a.dpd > 90 and a.tanggal_laporan=@PeriodeData 
    `;
    if (activeSegmen !== 'ALL SEGMEN') cifQuery += ` and a.Kode_Segment=@segmen`;
    if (activeAkad !== 'ALL AKAD') cifQuery += ` and a.Jenis_Akad=@Akad`;

    const qCif = await pool.request()
      .input('PeriodeData', activePeriode)
      .input('Akad', activeAkad)
      .input('segmen', activeSegmen)
      .query(cifQuery);

    qCif.rows.forEach((row: any) => {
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
    console.error("failed to fetch data from db:", e);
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
