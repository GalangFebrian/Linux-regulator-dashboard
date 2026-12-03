import { getPool, getPoolDMM } from "@/lib/db";
import { CashRecoveryPeriode, ReportCashRecoveryData, ReportCashRecoveryItem } from "@/lib/report-cash-recovery/types/cashRecovery";

function normalizePeriode(periode?: string): CashRecoveryPeriode {
  return periode?.toLowerCase() === "history" ? "history" : "current";
}

export async function getDefaultTanggalLaporan(periode: CashRecoveryPeriode = "current"): Promise<string> {
  try {
    const dataPool = periode === "history" ? await getPoolDMM() : await getPool();
    const q = await dataPool.query(`
      select to_char(max(tanggal_laporan), 'YYYY-MM-DD') as datenow
      from cash_recovery
    `);
    if (q.rows.length > 0 && q.rows[0].datenow) {
      return q.rows[0].datenow;
    }

    const mainPool = await getPool();
    const qRef = await mainPool.query(`
      select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow
      from ref_currentdate
      limit 1
    `);
    if (qRef.rows.length > 0 && qRef.rows[0].datenow) {
      return qRef.rows[0].datenow;
    }
  } catch (error) {
    console.error("Error fetching getDefaultTanggalLaporan:", error);
  }
  return "2025-11-30";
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

export async function getReportCashRecoveryFromDB(
  tanggalLaporan?: string,
  jenisAkad?: string,
  searchQuery?: string,
  periodeParam?: string
): Promise<ReportCashRecoveryData> {
  const periode = normalizePeriode(periodeParam);
  const selectedDate = tanggalLaporan || (await getDefaultTanggalLaporan(periode));

  let bankName = "PT MADANI INTELSYSDATA";
  let data: ReportCashRecoveryItem[] = [];
  const filterOptions = {
    jenisAkad: [] as { sandi: string; keterangan: string }[],
    tanggalLaporanCurrent: [] as string[],
    tanggalLaporanHistory: [] as string[],
  };

  try {
    const mainPool = await getPool();
    const dmmPool = await getPoolDMM();
    const dataPool = periode === "history" ? dmmPool : mainPool;

    // Fetch distinct available dates for Current (iPSAK413) & History (iPSAK413_DMM)
    try {
      const qDatesCur = await mainPool.query(`
        select distinct to_char(tanggal_laporan, 'YYYY-MM-DD') as dt
        from cash_recovery
        where tanggal_laporan is not null
        order by dt desc
      `);
      filterOptions.tanggalLaporanCurrent = qDatesCur.rows
        .map((r: any) => String(r.dt ?? ""))
        .filter(Boolean);
    } catch (err) {
      console.warn("Failed to fetch current tanggal_laporan options", err);
    }

    try {
      const qDatesHist = await dmmPool.query(`
        select distinct to_char(tanggal_laporan, 'YYYY-MM-DD') as dt
        from cash_recovery
        where tanggal_laporan is not null
        order by dt desc
      `);
      filterOptions.tanggalLaporanHistory = qDatesHist.rows
        .map((r: any) => String(r.dt ?? ""))
        .filter(Boolean);
    } catch (err) {
      console.warn("Failed to fetch history tanggal_laporan options", err);
    }

    // Fetch Bank Name from mainPool (iPSAK413)
    try {
      const qBank = await mainPool.query(`select keterangan from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
        bankName = qBank.rows[0].keterangan;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Jenis Akad filter options from mainPool (iPSAK413)
    try {
      const qJenisAkad = await mainPool.query(`select sandi, keterangan from ref_jenisakad order by sandi asc`);
      filterOptions.jenisAkad = qJenisAkad.rows.map((r: any) => ({
        sandi: String(r.sandi ?? ""),
        keterangan: String(r.keterangan ?? ""),
      }));
    } catch (err) {
      console.warn("Failed to fetch jenisAkad filter options", err);
    }

    // Fetch product & segment maps from mainPool (iPSAK413) so both Current and History (iPSAK413_DMM) enrich consistently
    const productMap = new Map<string, string>();
    try {
      const qProd = await mainPool.query(`select id::text as id, name from product`);
      for (const r of qProd.rows) {
        productMap.set(String(r.id ?? ""), String(r.name ?? ""));
      }
    } catch (err) {
      console.warn("Failed to fetch product lookup", err);
    }

    const segmentMap = new Map<string, string>();
    try {
      const qSeg = await mainPool.query(`select id::text as id, name from segment where kodeform = 'LGD'`);
      for (const r of qSeg.rows) {
        segmentMap.set(String(r.id ?? ""), String(r.name ?? ""));
      }
    } catch (err) {
      console.warn("Failed to fetch segment lookup", err);
    }

    // Main query from cash_recovery on selected pool (iPSAK413 for current, iPSAK413_DMM for history)
    try {
      let query = `
        select
          a.no_referensi,
          to_char(a.tanggal_laporan, 'YYYY-MM-DD') as tanggal_laporan,
          a.branch_code,
          a.nomor_rekening,
          a.cif,
          a.jenis_akad,
          a.kode_produkkredit,
          a.kode_segment,
          a.kode_valuta,
          to_char(a.tanggal_macet, 'YYYY-MM-DD') as tanggal_macet,
          to_char(a.tanggal_cutoff, 'YYYY-MM-DD') as tanggal_cutoff,
          to_char(a.tanggal_evaluasiakhir, 'YYYY-MM-DD') as tanggal_evaluasiakhir,
          a.persentase_sukubunga,
          a.status_default,
          a.start_defaultbalance,
          a.evaluation_datebalance,
          a.cash_paymentrecovery,
          a.baselgd,
          a.method,
          a.parameter_1,
          a.parameter_2,
          to_char(a.tanggal_data, 'YYYY-MM-DD') as tanggal_data,
          a.assetdamage,
          a.bulan_pasca_default,
          a.persenprorate,
          a.effective_profit_rate
        from cash_recovery as a
        where to_char(a.tanggal_laporan, 'YYYY-MM-DD') = $1
      `;

      const queryParams: any[] = [selectedDate];

      if (jenisAkad && jenisAkad !== "ALL") {
        const akadList = jenisAkad
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (akadList.length > 0) {
          queryParams.push(akadList);
          query += ` and a.jenis_akad = any($${queryParams.length}::text[])`;
        }
      }

      if (searchQuery) {
        queryParams.push(`%${searchQuery}%`);
        query += ` and (a.nomor_rekening ilike $${queryParams.length} or a.cif ilike $${queryParams.length})`;
      }

      query += ` order by a.no_referensi asc`;

      const qData = await dataPool.query(query, queryParams);

      data = qData.rows.map((r: any) => {
        const kodeProduk = r.kode_produkkredit != null ? String(r.kode_produkkredit) : "";
        const kodeSegment = r.kode_segment != null ? String(r.kode_segment) : "";
        return {
          no_referensi: Number(r.no_referensi) || 0,
          tanggal_laporan: r.tanggal_laporan ?? "",
          branch_code: r.branch_code ?? "",
          nomor_rekening: r.nomor_rekening != null ? String(r.nomor_rekening) : "",
          cif: r.cif != null ? String(r.cif) : "",
          jenis_akad: r.jenis_akad ?? "",
          kode_produkkredit: kodeProduk,
          keterangan_product: productMap.get(kodeProduk) ?? "",
          kode_segment: kodeSegment,
          keterangan_segment: segmentMap.get(kodeSegment) ?? "",
          kode_valuta: r.kode_valuta ?? "",
          tanggal_macet: r.tanggal_macet ?? "",
          tanggal_cutoff: r.tanggal_cutoff ?? "",
          tanggal_evaluasiakhir: r.tanggal_evaluasiakhir ?? "",
          persentase_sukubunga: Number(r.persentase_sukubunga) || 0,
          status_default: r.status_default ?? "",
          start_defaultbalance: Number(r.start_defaultbalance) || 0,
          evaluation_datebalance: Number(r.evaluation_datebalance) || 0,
          cash_paymentrecovery: Number(r.cash_paymentrecovery) || 0,
          baselgd: Number(r.baselgd) || 0,
          method: r.method ?? "",
          parameter_1: r.parameter_1 ?? "",
          parameter_2: r.parameter_2 ?? "",
          tanggal_data: r.tanggal_data ?? "",
          assetdamage: r.assetdamage ?? "",
          bulan_pasca_default: Number(r.bulan_pasca_default) || 0,
          persenprorate: Number(r.persenprorate) || 0,
          effective_profit_rate: Number(r.effective_profit_rate) || 0,
        };
      });
    } catch (e) {
      console.error("Error executing report-cash-recovery query:", e);
    }
  } catch (error) {
    console.error("Error getting connection pool:", error);
  }

  return JSON.parse(
    JSON.stringify({
      meta: {
        bankName,
        periode,
        tanggalLaporan: selectedDate,
        tanggalCetak: new Date().toLocaleDateString("id-ID"),
        filterOptions,
      },
      data,
    })
  );
}
