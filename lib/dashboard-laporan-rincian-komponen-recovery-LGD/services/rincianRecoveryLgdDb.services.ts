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
    const qTheme = await pool.query(`select * from ref_dashboard_theme where is_active = true`);
    if (qTheme.rows.length > 0) {
      theme = qTheme.rows[0];
    }
    const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
      bankName = qBank.rows[0].keterangan;
    }

    if (!tanggalPosisiData) {
      try {
        const qDate = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`);
        if (qDate.rows.length > 0 && qDate.rows[0].datenow) {
          tanggalPosisiData = qDate.rows[0].datenow;
        }
      } catch (e) {
        tanggalPosisiData = "2025-12-31";
      }
    }

    if (!tanggalPosisiData) {
      tanggalPosisiData = "2025-12-31";
    }

    const qAgg = await pool.query(`
      select
        sum(coalesce(a.startdefaultbalance, 0)) as total_stage2_ead,
        avg(case when a.cashrecoveryrate + a.collateralrecoveryrate > 1 then 1 else a.cashrecoveryrate + a.collateralrecoveryrate end) * 100 as average_recoveryrate,
        sum(coalesce(b.nominal_biaya, 0)) as direct_cost,
        sum(coalesce(a.pv_cash_recovery, 0)) as cash_recovery,
        sum(coalesce(b.nominal_haircut, 0)) as haircut,
        sum(coalesce(a.pv_collateral_recovery, 0)) as net_agunan,
        sum(coalesce(a.totalrecovery, 0)) as total_net_recovery
      from lgd_calculation_detail a
      left join lgd_collateral_recovery b on a.nomorrekening = b.nomor_rekening and to_char(b.tanggal_laporan, 'YYYY-MM-DD') = $1
      left join ref_jenisakad c on a.jenisakad = c.sandi
      where to_char(a.tanggallaporan, 'YYYY-MM-DD') = $1
    `, [tanggalPosisiData]);

    if (qAgg.rows.length > 0) {
      const agg = qAgg.rows[0];
      const tEad = Number(agg.total_stage2_ead) || 0;
      const avgRec = Number(agg.average_recoveryrate) || 0;
      const dCost = Number(agg.direct_cost) || 0;
      const cRec = Number(agg.cash_recovery) || 0;
      const haircut = Number(agg.haircut) || 0;
      const netAg = Number(agg.net_agunan) || 0;
      const tNetRec = Number(agg.total_net_recovery) || 0;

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

    const qTable = await pool.query(`
      select
        a.nomorrekening as no_fasilitas,
        c.keterangan as akad,
        a.startdefaultbalance as ead_macet,
        a.pv_cash_recovery as cash_recovery,
        b.net_agunan,
        a.totalrecovery as total_net_recovery
      from lgd_calculation_detail a
      left join lgd_collateral_recovery b on a.nomorrekening = b.nomor_rekening and to_char(b.tanggal_laporan, 'YYYY-MM-DD') = $1
      left join ref_jenisakad c on a.jenisakad = c.sandi
      where to_char(a.tanggallaporan, 'YYYY-MM-DD') = $1
    `, [tanggalPosisiData]);

    tableData = qTable.rows.map((row: any) => ({
      noFasilitas: row.no_fasilitas || "-",
      akad: row.akad || "-",
      eadMacet: Number(row.ead_macet) || 0,
      cashRecovery: Number(row.cash_recovery) || 0,
      netAgunan: Number(row.net_agunan) || 0,
      totalNetRecovery: Number(row.total_net_recovery) || 0,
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
