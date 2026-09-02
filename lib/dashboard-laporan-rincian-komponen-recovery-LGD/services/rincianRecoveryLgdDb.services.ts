import { getPool } from "@/lib/db";
import { LgdRecoveryDashboardData } from "../types/rincianRecoveryLgdDb";

export const getDashboardRincianRecoveryLGD = async (tanggalFilter?: string): Promise<LgdRecoveryDashboardData> => {
  let bankName = "PT Bank Syariah";
  let tableData: any[] = [];
  let summaryData = {
    totalStage2Ead: 0,
    averageRecoveryRate: 0,
    totalDirectCosts: 0,
  };
  let wData: any[] = [];
  let dData: any[] = [];
  let theme: any = null;
  let tanggalPosisiData = tanggalFilter;

  try {
    const pool = await getPool();
    const qTheme = await pool.request().query(`SELECT * FROM Ref_Dashboard_Theme where is_active='1'`);
    if (qTheme.recordset.length > 0) {
      theme = qTheme.recordset[0];
    }
    const qBank = await pool.request().query(`select top 1 KETERANGAN from Ref_NamaBank`);
    if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
      bankName = qBank.recordset[0].KETERANGAN;
    }

    if (!tanggalPosisiData) {
      try {
        const qDate = await pool.request().query(`select FORMAT(EOMONTH(DATEADD(m,-1,DateNow)), 'yyyy-MM-dd') as DateNow from Ref_CurrentDate`);
        if (qDate.recordset.length > 0 && qDate.recordset[0].DateNow) {
          tanggalPosisiData = qDate.recordset[0].DateNow;
        }
      } catch (e) {
        tanggalPosisiData = "2026-08-31";
      }
    }

    const request = pool.request();
    if (tanggalPosisiData) {
      request.input('tanggalPosisiData', tanggalPosisiData);
    }

    const qAgg = await request.query(`
      select
        SUM(ISNULL(a.startDefaultBalance,'0')) as Total_Stage2_EAD,
		    AVG(CASE WHEN a.cashRecoveryRate + a.collateralRecoveryRate > 1 THEN 1 ELSE a.cashRecoveryRate + a.collateralRecoveryRate END) * 100 as Average_RecoveryRate,
		    SUM(ISNULL(b.Nominal_Biaya,'0')) as Direct_Cost,
        SUM(ISNULL(a.pv_cash_recovery,'0')) as Cash_Recovery,
        SUM(ISNULL(b.Nominal_Haircut,'0')) as Haircut,
        SUM(ISNULL(a.PV_Collateral_Recovery,'0')) as Net_Agunan,
        SUM(ISNULL(a.totalRecovery,'0')) as Total_Net_Recovery
      from LGD_Calculation_Detail a
      left join LGD_Collateral_Recovery b on a.nomorRekening = b.Nomor_Rekening and b.Tanggal_Laporan = @tanggalPosisiData
      left join Ref_JenisAkad c on a.jenisAkad = c.SANDI
      where a.tanggalLaporan = @tanggalPosisiData
    `);

    if (qAgg.recordset.length > 0) {
      const agg = qAgg.recordset[0];
      const tEad = agg.Total_Stage2_EAD || 0;
      const avgRec = agg.Average_RecoveryRate || 0;
      const dCost = agg.Direct_Cost || 0;
      const cRec = agg.Cash_Recovery || 0;
      const haircut = agg.Haircut || 0;
      const netAg = agg.Net_Agunan || 0;
      const tNetRec = agg.Total_Net_Recovery || 0;

      summaryData = {
        totalStage2Ead: tEad,
        averageRecoveryRate: Number(avgRec.toFixed(2)),
        totalDirectCosts: dCost,
      };

      const base2 = tEad - cRec;
      const base3 = base2 - haircut;
      const base4 = base3 - dCost;

      wData = [
        { name: "EAD Macet (Gross)", range: [0, tEad], value: tEad, fill: "#1f4e5a", isTotal: true },
        { name: "- Cash Recovery", range: [base2, tEad], value: cRec, fill: "#21888e" },
        { name: "- Haircut (Pasar/Likuiditas)", range: [base3, base2], value: haircut, fill: "#21888e" },
        { name: "- Direct Cost (Lelang/Legal)", range: [base4, base3], value: dCost, fill: "#21888e" },
        { name: "Net Collateral Recovery", range: [0, netAg], value: netAg, fill: "#1f4e5a", isTotal: true },
        { name: "Total Net Recovery", range: [0, tNetRec], value: tNetRec, fill: "#21888e", isTotal: true },
      ];

      const totForDonut = cRec + netAg;
      const pctCRec = totForDonut > 0 ? ((cRec / totForDonut) * 100).toFixed(1) + "%" : "0%";
      const pctNetAg = totForDonut > 0 ? ((netAg / totForDonut) * 100).toFixed(1) + "%" : "0%";

      dData = [
        { name: "Cash Recovery", value: cRec, percentage: pctCRec },
        { name: "Net Collateral Recovery", value: netAg, percentage: pctNetAg },
      ];
    }

    const qTable = await request.query(`
      select
        a.nomorRekening as No_Fasilitas,
        c.KETERANGAN as Akad,
        a.startDefaultBalance as EAD_Macet,
        a.pv_cash_recovery as Cash_Recovery,
        b.Net_Agunan,
        a.totalRecovery as Total_Net_Recovery
      from LGD_Calculation_Detail a
      left join LGD_Collateral_Recovery b on a.nomorRekening = b.Nomor_Rekening and b.Tanggal_Laporan = @tanggalPosisiData
      left join Ref_JenisAkad c on a.jenisAkad = c.SANDI
      where a.tanggalLaporan = @tanggalPosisiData
    `);

    tableData = qTable.recordset.map((row: any) => ({
      noFasilitas: row.No_Fasilitas || "-",
      akad: row.Akad || "-",
      eadMacet: row.EAD_Macet || 0,
      cashRecovery: row.Cash_Recovery || 0,
      netAgunan: row.Net_Agunan || 0,
      totalNetRecovery: row.Total_Net_Recovery || 0,
    }));
  } catch (error) {
    console.error("Error fetching data:", error);
  }

  return {
    meta: {
      periodeEkstraksi: "31 Agustus 2026",
      scope: "Mutlak Stage 2 (Default)",
      bankName,
      tanggalPosisiData: tanggalPosisiData, // Gunakan variabel lokal agar nilai DB terbaca
    },
    summary: summaryData,
    waterfallData: wData,
    donutData: dData,
    theme,
    tableData,
  };
};
