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
    const q = await pool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
       from ref_currentdate limit 1
    `);

    if (q.rows.length > 0 && q.rows[0].datenow) {
      return q.rows[0].datenow;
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
  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT Bank Syariah";

  // 0.5 Fetch Valuta List
  const qVal = await pool.query(`select sandi_referensi as sandi, keterangan as keterangan from ref_jenisvaluta`);
  const valutaList = qVal.rows.map((row: any) => ({
    sandi: row.sandi,
    keterangan: row.keterangan
  }));

  // 0.6 Fetch Akad List
  const qAkad = await pool.query(`select keterangan from ref_jenisakad where keterangan is not null`);
  const akadList = qAkad.rows.map((row: any) => row.keterangan);

  // 0.7 Fetch Aksi List
  const qAksi = await pool.query(`select distinct rulename from gl_mapping_header where rulecode is not null`);
  const aksiList = qAksi.rows.map((row: any) => row.rulename);

  // 1. Fetch Ringkasan Jurnal (Query Bagian 1)
  const params1: any[] = [periodeStart, periodeEnd];
  let query1 = `
      select
        c.keterangan as jenis_akad,
        b.rulename as aksi_akuntansi,
        a.nominal as total_delta,
        a.akundebet as coa_debet,
        a.akunkredit as coa_kredit,
        a.periodelaporan as periodelaporan
      from trx_jurnal_ckpn a
      left join gl_mapping_header b on a.ruleid = b.ruleid
      left join ref_jenisakad c on a.akad = c.sandi
      where a.periodelaporan between $1 and $2
  `;

  if (akad !== "ALL") {
    params1.push(akad);
    query1 += ` and c.keterangan = $${params1.length} `;
  }
  if (aksi !== "ALL") {
    params1.push(aksi);
    query1 += ` and b.rulename = $${params1.length} `;
  }
  query1 += `order by c.keterangan, b.rulename`;

  let totalDeltaTopup = 0;
  let totalDeltaRilis = 0;
  let ringkasanJurnal: JurnalVoucherAgregatItem[] = [];

  try {
    const q1 = await pool.query(query1, params1);
    ringkasanJurnal = q1.rows.map((row: any, idx: number) => {
      const aksiVal = row.aksi_akuntansi || "-";
      const delta = Number(row.total_delta) || 0;

      if (aksiVal.toUpperCase().includes("TOP")) {
        totalDeltaTopup += delta;
      } else {
        totalDeltaRilis += delta;
      }

      return {
        no: idx + 1,
        jenisAkad: row.jenis_akad || "N/A",
        aksiAkuntansi: aksiVal,
        totalDelta: delta,
        coaDebet: row.coa_debet || "",
        coaKredit: row.coa_kredit || "",
        narasiJurnal: row.narasi_jurnal || "",
      };
    });
  } catch (e) {
    console.error("Failed to fetch summary from trx_jurnal_ckpn:", e);
  }

  // 2. Fetch Aksi Akuntansi (Dinamis) Audit Trail (Query Bagian 2)
  const params2: any[] = [periodeStart, periodeEnd];
  let query2 = `
      select
        a.no_rekening as no_fasilitas,
        b.cif as cif,
        c.keterangan as jenis_akad,
        a.stage as stage,
        coalesce(b.baki_debet, 0) as ead_netto,
        coalesce(a.ecl, 0) as target_ecl,
        coalesce(f.total_nominal_ckpn, 0) as saldo_ckpn,
        (coalesce(a.ecl, 0) - coalesce(f.total_nominal_ckpn, 0)) as delta,
        e.rulename as aksi_akunt,
        d.akundebet as coa_debet,
        d.akunkredit as coa_kredit,
        a.periodelaporan as periodelaporan
      from trx_hasil_perhitungan_ecl a
      inner join kredit b on a.no_rekening = b.nomor_rekening
      left join ref_jenisakad c on a.akad = c.sandi
      left join trx_jurnal_ckpn d on b.branch_code = d.cabang and b.jenis_akad = d.akad
      left join gl_mapping_header e on a.jenistransaksi = e.rulecode
      left join fact_psak413_ckpn_final_detail_bulanlalu f
        on b.nomor_rekening = f.no_rekening
        and f.tgl_proses = (case when a.periodelaporan ~ '^\\d{4}-\\d{2}-\\d{2}$' then (date_trunc('month', a.periodelaporan::date) - interval '1 day')::date end)
      where a.periodelaporan between $1 and $2
  `;

  if (akad !== "ALL") {
    params2.push(akad);
    query2 += ` and c.keterangan = $${params2.length} `;
  }
  if (aksi !== "ALL") {
    params2.push(aksi);
    query2 += ` and e.rulename = $${params2.length} `;
  }
  if (search) {
    params2.push(`%${search}%`);
    query2 += ` and (a.no_rekening ilike $${params2.length} or b.cif ilike $${params2.length}) `;
  }

  query2 += `order by c.keterangan, e.rulename${isExport ? "" : " limit 2000"}`;

  let topupCount = 0;
  let rilisCount = 0;
  let detailAuditTrail: DetailAuditTrailItem[] = [];

  try {
    const q2 = await pool.query(query2, params2);
    detailAuditTrail = q2.rows.map((row: any) => {
      const aksiVal = row.aksi_akunt || "-";
      if (aksiVal.toUpperCase().includes("TOP")) topupCount++;
      else rilisCount++;

      return {
        noFasilitas: row.no_fasilitas || "Unknown",
        cif: row.cif || "",
        jenisAkad: row.jenis_akad || "N/A",
        stage: row.stage || "",
        valuta: row.valuta || "IDR",
        eadNetto: Number(row.ead_netto) || 0,
        targetEcl: Number(row.target_ecl) || 0,
        saldoCkpn: Number(row.saldo_ckpn) || 0,
        delta: Number(row.delta) || 0,
        aksiAkuntansi: aksiVal,
        coaDebet: row.coa_debet || "",
        coaKredit: row.coa_kredit || "",
        narasiJurnal: row.narasi_jurnal || "",
      };
    });
  } catch (e) {
    console.error("Failed to fetch detail from trx_hasil_perhitungan_ecl:", e);
  }

  // 3. Aggregate Subtotals per Akad from DB to include all data without limit
  const params3: any[] = [periodeStart, periodeEnd];
  let query3 = `
      select
        c.keterangan as jenis_akad,
        sum(coalesce(b.baki_debet, 0)) as sumeadnetto,
        sum(coalesce(a.ecl, 0)) as sumtargetecl,
        sum(coalesce(f.total_nominal_ckpn, 0)) as sumsaldockpn,
        sum(coalesce(a.ecl, 0) - coalesce(f.total_nominal_ckpn, 0)) as sumdelta,
        count(*) as countfasilitas,
        e.rulename as aksi_akuntansi
      from trx_hasil_perhitungan_ecl a
      inner join kredit b on a.no_rekening = b.nomor_rekening
      left join ref_jenisakad c on a.akad = c.sandi
      left join trx_jurnal_ckpn d on b.branch_code = d.cabang and b.jenis_akad = d.akad
      left join gl_mapping_header e on a.jenistransaksi = e.rulecode
      left join fact_psak413_ckpn_final_detail_bulanlalu f
        on b.nomor_rekening = f.no_rekening
        and f.tgl_proses = (case when a.periodelaporan ~ '^\\d{4}-\\d{2}-\\d{2}$' then (date_trunc('month', a.periodelaporan::date) - interval '1 day')::date end)
      where a.periodelaporan between $1 and $2
  `;

  if (akad !== "ALL") {
    params3.push(akad);
    query3 += ` and c.keterangan = $${params3.length} `;
  }
  if (aksi !== "ALL") {
    params3.push(aksi);
    query3 += ` and e.rulename = $${params3.length} `;
  }
  if (search) {
    params3.push(`%${search}%`);
    query3 += ` and (a.no_rekening ilike $${params3.length} or b.cif ilike $${params3.length}) `;
  }

  query3 += ` group by c.keterangan, e.rulename `;

  let subtotalsByAkad: SubtotalAkadItem[] = [];
  try {
    const q3 = await pool.query(query3, params3);
    subtotalsByAkad = q3.rows.map((row: any) => ({
      jenisAkad: row.jenis_akad || "N/A",
      aksiAkuntansi: row.aksi_akuntansi || "-",
      sumEadNetto: Number(row.sumeadnetto) || 0,
      sumTargetEcl: Number(row.sumtargetecl) || 0,
      sumSaldoCkpn: Number(row.sumsaldockpn) || 0,
      sumDelta: Number(row.sumdelta) || 0,
      countFasilitas: Number(row.countfasilitas) || 0,
    }));
  } catch (e) {
    console.error("Failed to fetch subtotals from trx_hasil_perhitungan_ecl:", e);
  }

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
