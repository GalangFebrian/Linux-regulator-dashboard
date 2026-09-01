import { getPool } from "@/lib/db";
import {
  ReportJurnalCkpnData,
  JurnalVoucherAgregatItem,
  DetailAuditTrailItem,
  SubtotalAkadItem
} from "@/lib/laporan-rekonsiliasi-delta-ckpn/types/jurnalCkpn";

export async function getDefaultPeriode(): Promise<string> {
  try {
    const pool = await getPool();
    const q = await pool.request().query(`
      SELECT TOP 1 CONVERT(varchar(10), EOMONTH(DATEADD(m,-1,DateNow)), 120) AS DateNow
      FROM Ref_CurrentDate
    `);

    if (q.recordset.length > 0 && q.recordset[0].DateNow) {
      return q.recordset[0].DateNow;
    }
  } catch (error) {
    console.error("Error fetching getDefaultPeriode:", error);
  }
  return "2025-12-31"; // Fallback if table is empty or error
}

export async function getLaporanJurnalCkpnSyariahFromDB(
  periodeStart: string,
  periodeEnd: string,
  isExport: boolean = false,
  valuta: string = "ALL",
  akad: string = "ALL",
  aksi: string = "ALL",
  search: string = ""
): Promise<ReportJurnalCkpnData> {
  const pool = await getPool();

  // 0. Fetch Bank Name
  const qBank = await pool.request().query(`select top 1 KETERANGAN from Ref_NamaBank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT Bank Syariah";

  // 0.5 Fetch Valuta List
  const qVal = await pool.request().query(`select SANDI_REFERENSI as sandi, KETERANGAN as keterangan from Ref_JenisValuta`);
  const valutaList = qVal.recordset.map((row: any) => ({
    sandi: row.sandi,
    keterangan: row.keterangan
  }));

  // 0.6 Fetch Akad List
  const qAkad = await pool.request().query(`select KETERANGAN from Ref_JenisAkad where KETERANGAN is not null`);
  const akadList = qAkad.recordset.map((row: any) => row.KETERANGAN);

  // 0.7 Fetch Aksi List
  const qAksi = await pool.request().query(`select distinct RuleName from GL_MAPPING_HEADER where RuleCode is not null`);
  const aksiList = qAksi.recordset.map((row: any) => row.RuleName);

  // 1. Fetch Ringkasan Jurnal (Query Bagian 1)
  let query1 = `
      SELECT 
      Jenis_Akad
      ,Aksi_Akuntansi
      ,Total_Delta
      ,COA_Debet
      ,COA_Kredit
      ,PeriodeLaporan
      FROM Report_Jurnal_Voucher_Agregat
      where PeriodeLaporan BETWEEN @periodeStart AND @periodeEnd
  `;

  if (akad !== "ALL") {
    query1 += ` and Jenis_Akad = @akad `;
  }
  if (aksi !== "ALL") {
    query1 += ` and Aksi_Akuntansi = @aksi `;
  }
  query1 += `ORDER BY Jenis_Akad, Aksi_Akuntansi`;

  const q1 = await pool.request()
    .input('periodeStart', periodeStart)
    .input('periodeEnd', periodeEnd)
    .input('akad', akad)
    .input('aksi', aksi)
    .query(query1);

  let totalDeltaTopup = 0;
  let totalDeltaRilis = 0;

  const ringkasanJurnal: JurnalVoucherAgregatItem[] = q1.recordset.map((row, idx) => {
    const aksi = row.Aksi_Akuntansi || "-";
    const delta = Number(row.Total_Delta) || 0;

    if (aksi.toUpperCase().includes("TOP")) {
      totalDeltaTopup += delta;
    } else {
      totalDeltaRilis += delta;
    }

    return {
      no: idx + 1,
      jenisAkad: row.Jenis_Akad || "N/A",
      aksiAkuntansi: aksi,
      totalDelta: delta,
      coaDebet: row.COA_Debet || "",
      coaKredit: row.COA_Kredit || "",
      narasiJurnal: row.Narasi_Jurnal || "",
    };
  });

  // 2. Fetch Aksi Akuntansi (Dinamis) Audit Trail (Query Bagian 2)
  // LIMIT 500 ditambahkan untuk menghindari 'Maximum call stack size exceeded' saat merender ribuan baris di UI, namun diabaikan saat export
  const topClause = isExport ? "" : "TOP 2000";
  let query2 = `
      SELECT  ${topClause}
      No_Fasilitas
      ,CIF
      ,Jenis_Akad
      ,Stage
      ,EAD_Netto
      ,Target_ECL
      ,Saldo_CKPN
      ,Delta
      ,Aksi_Akuntansi as Aksi_Akunt
      ,COA_Debet
      ,COA_Kredit
      ,PeriodeLaporan
      FROM Report_Detail_AuditTrail_COA
      where PeriodeLaporan BETWEEN @periodeStart AND @periodeEnd
  `;

  // Valuta tidak ada di view Report_Detail_AuditTrail_COA
  if (akad !== "ALL") {
    query2 += ` and Jenis_Akad = @akad `;
  }
  if (aksi !== "ALL") {
    query2 += ` and Aksi_Akuntansi = @aksi `;
  }
  if (search) {
    query2 += ` and (No_Fasilitas like @search or CIF like @search) `;
  }

  query2 += `ORDER BY Jenis_Akad, Aksi_Akuntansi`;

  const q2 = await pool.request()
    .input('valuta', valuta)
    .input('periodeStart', periodeStart)
    .input('periodeEnd', periodeEnd)
    .input('akad', akad)
    .input('aksi', aksi)
    .input('search', `%${search}%`)
    .query(query2);

  let topupCount = 0;
  let rilisCount = 0;

  const detailAuditTrail: DetailAuditTrailItem[] = q2.recordset.map((row) => {
    const aksi = row.Aksi_Akunt || "-";
    if (aksi.toUpperCase().includes("TOP")) topupCount++;
    else rilisCount++;

    return {
      noFasilitas: row.No_Fasilitas || "Unknown",
      cif: row.CIF || "",
      jenisAkad: row.Jenis_Akad || "N/A",
      stage: row.Stage || "",
      valuta: row.Valuta || "IDR",
      eadNetto: Number(row.EAD_Netto) || 0,
      targetEcl: Number(row.Target_ECL) || 0,
      saldoCkpn: Number(row.Saldo_CKPN) || 0,
      delta: Number(row.Delta) || 0,
      aksiAkuntansi: aksi,
      coaDebet: row.COA_Debet || "",
      coaKredit: row.COA_Kredit || "",
      narasiJurnal: row.Narasi_Jurnal || "",
    };
  });

  // 3. Aggregate Subtotals per Akad from DB to include all data without TOP clause
  let query3 = `
      SELECT
	    Jenis_Akad
	    ,SUM(EAD_Netto) as sumEadNetto
	    ,SUM(Target_ECL) as sumTargetEcl
	    ,SUM(Saldo_CKPN) as sumSaldoCkpn
	    ,SUM(Delta) as sumDelta
		  ,Aksi_Akuntansi
      FROM Report_Detail_AuditTrail_COA
      where PeriodeLaporan BETWEEN @periodeStart AND @periodeEnd
  `;

  // Valuta tidak ada di view Report_Detail_AuditTrail_COA
  if (akad !== "ALL") {
    query3 += ` and Jenis_Akad = @akad `;
  }
  if (aksi !== "ALL") {
    query3 += ` and Aksi_Akuntansi = @aksi `;
  }
  if (search) {
    query3 += ` and (No_Fasilitas like @search or CIF like @search) `;
  }

  query3 += ` GROUP BY Jenis_Akad, Aksi_Akuntansi `;

  const q3 = await pool.request()
    .input('valuta', valuta)
    .input('periodeStart', periodeStart)
    .input('periodeEnd', periodeEnd)
    .input('akad', akad)
    .input('aksi', aksi)
    .input('search', `%${search}%`)
    .query(query3);

  const subtotalsByAkad: SubtotalAkadItem[] = q3.recordset.map((row) => ({
    jenisAkad: row.Jenis_Akad || "N/A",
    aksiAkuntansi: row.Aksi_Akuntansi || "-",
    sumEadNetto: Number(row.sumEadNetto) || 0,
    sumTargetEcl: Number(row.sumTargetEcl) || 0,
    sumSaldoCkpn: Number(row.sumSaldoCkpn) || 0,
    sumDelta: Number(row.sumDelta) || 0,
    countFasilitas: Number(row.countFasilitas) || 0,
  }));

  // 4. Calculate Total Bank from subtotals
  const totalBank = subtotalsByAkad.reduce(
    (acc, curr) => {
      acc.eadNetto += curr.sumEadNetto;
      acc.targetEcl += curr.sumTargetEcl;
      acc.saldoCkpn += curr.sumSaldoCkpn;
      acc.delta += curr.sumDelta;
      return acc;
    },
    { eadNetto: 0, targetEcl: 0, saldoCkpn: 0, delta: 0 }
  );

  const totalFasilitas = subtotalsByAkad.reduce((sum, curr) => sum + curr.countFasilitas, 0);

  // Filter subtotals to only include akads that are visible in the TOP 2000 detail table
  const akadsInTable = new Set(detailAuditTrail.map(item => item.jenisAkad));
  const filteredSubtotalsByAkad = subtotalsByAkad.filter(subtotal => akadsInTable.has(subtotal.jenisAkad));

  return {
    meta: {
      bankName: bankName,
      reportCode: "RPT-FIN-JV-002",
      reportTitle: "Laporan Rekonsiliasi Delta CKPN & Instruksi Jurnal Berbasis Akad",
      snapshotDate: `${periodeStart} s/d ${periodeEnd}`,
      startDate: periodeStart,
      endDate: periodeEnd,
      currency: valuta,
      checkerRole: "Finance Head",
      makerRole: "Accountant RIS",
      valutaList: valutaList,
      akadList: akadList,
      aksiList: aksiList,
    },
    summaryCards: {
      totalDeltaTopup,
      totalDeltaRilis,
      netDelta: totalDeltaTopup - totalDeltaRilis, // Total Impact
      totalFasilitas,
      topupCount,
      rilisCount,
    },
    ringkasanJurnal,
    detailAuditTrail,
    subtotalsByAkad: filteredSubtotalsByAkad,
    totalBank,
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
