import { getPool } from "@/lib/db";

export interface AkadItem {
  sandi: string;
  keterangan: string;
}

export interface LgdProjectionFilterData {
  posisiData: string;
  akadList: AkadItem[];
}

export async function getLgdProjectionFilters(): Promise<LgdProjectionFilterData> {
  try {
    const pool = await getPool();

    // Fetch Posisi Data
    const qDate = await pool.request().query(`
      SELECT TOP 1 CONVERT(varchar(10), EOMONTH(DATEADD(m,-1,DateNow)), 120) AS DateNow
      FROM Ref_CurrentDate
    `);

    let posisiData = "31-Jul-2026"; // Fallback
    if (qDate.recordset.length > 0 && qDate.recordset[0].DateNow) {
      posisiData = qDate.recordset[0].DateNow;
    }

    // Fetch Jenis Akad
    const qAkad = await pool.request().query(`
      select SANDI, KETERANGAN from Ref_JenisAkad where KETERANGAN is not null
    `);

    const akadList: AkadItem[] = qAkad.recordset.map((row: any) => ({
      sandi: row.SANDI,
      keterangan: row.KETERANGAN
    }));

    // If we want a default "ALL AKAD SYARIAH" option
    if (!akadList.find(a => a.sandi === "ALL")) {
      akadList.unshift({ sandi: "ALL", keterangan: "ALL AKAD SYARIAH" });
    }

    return {
      posisiData,
      akadList
    };
  } catch (error) {
    console.error("Failed to fetch LGD Projection filters:", error);
    return {
      posisiData: "31-Jul-2026",
      akadList: [{ sandi: "ALL", keterangan: "ALL AKAD SYARIAH" }]
    };
  }
}

export interface WatchlistItem {
  cif: string;
  nama: string;
  deskripsi: string;
  ead: string;
  metode: string;
  proyeksi: string;
  status: string;
  isAlert: boolean;
}

export interface ExecutiveSummaryData {
  totalEad: number;
  projectedAvgLgd: number;
  totalProjectedLoss: number;
  unsecuredFloorAlert: number;
}

export async function getLgdProjectionExecutiveSummary(akad: string, periode: string): Promise<ExecutiveSummaryData> {
  try {
    const pool = await getPool();
    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    let akadFilterOuter = "";
    let akadFilterInner = "";
    if (akad && akad !== "ALL") {
      akadFilterOuter = "and a.Jenis_Akad=@Akad";
      akadFilterInner = "and Jenis_Akad=@Akad";
      req.input("Akad", akad);
    }

    const queryEad = `
      select sum(TOTAL_EAD) as TOTAL_EAD from (
        select
        SUM(BakiDebet_Used_Unused) as TOTAL_EAD
        ,a.Jenis_Akad
        ,a.Tanggal_Laporan
        from EAD_For_Loan a
        left join LGD_Calculation_Detail b on a.Nomor_Rekening = b.nomorRekening
        left join ms_ecl_akad_parameter c on a.Jenis_Akad = c.akad_code
        where a.Tanggal_Laporan=@PeriodeLaporan ${akadFilterOuter}
        group by a.Jenis_Akad,a.Tanggal_Laporan
      ) as t
    `;

    const qDataEad = await req.query(queryEad);
    const totalEad = qDataEad.recordset.length > 0 ? (parseFloat(qDataEad.recordset[0].TOTAL_EAD) || 0) : 0;

    let akadInnerSelect = "Jenis_Akad, ";
    let akadJoin = "and a.Jenis_Akad = d.Jenis_Akad";
    let akadGroup = "a.Jenis_Akad, ";

    if (akad === "ALL") {
      akadInnerSelect = "";
      akadJoin = "";
      akadGroup = "";
    }

    const queryLgd = `
      select sum(PROJECTED_AVG_LGD) as PROJECTED_AVG_LGD from (
        select 
        CASE WHEN a.Stage='2' THEN (convert(float,COUNT(*)) / convert(float,Total_RekEAD)) * 100 END AS PROJECTED_AVG_LGD
        ,${akadGroup}a.Tanggal_Laporan
        from EAD_For_Loan a
        left join LGD_Calculation_Detail b on a.Nomor_Rekening = b.nomorRekening
        left join ms_ecl_akad_parameter c on a.Jenis_Akad = c.akad_code
        inner join (
           select COUNT(*) as Total_RekEAD , ${akadInnerSelect} Tanggal_Laporan 
           from EAD_For_Loan 
           where Tanggal_Laporan=@PeriodeLaporan ${akadFilterInner} 
           group by ${akadInnerSelect} Tanggal_Laporan
        ) d on a.Tanggal_Laporan = d.Tanggal_Laporan ${akadJoin}
        where a.Tanggal_Laporan=@PeriodeLaporan ${akadFilterOuter}
        group by ${akadGroup}a.Tanggal_Laporan,a.Stage,Total_RekEAD
      ) a where PROJECTED_AVG_LGD is not null
    `;

    const qDataLgd = await req.query(queryLgd);
    const projectedAvgLgd = qDataLgd.recordset.length > 0 ? (parseFloat(qDataLgd.recordset[0].PROJECTED_AVG_LGD) || 0) : 0;

    const queryLoss = `
      select sum(TOTAL_PROJECTED_LOSS) as TOTAL_PROJECTED_LOSS from (
        select 
        CASE WHEN a.Stage='2' THEN SUM(a.BakiDebet_Used_Unused) END AS TOTAL_PROJECTED_LOSS
        ,a.Tanggal_Laporan
        from EAD_For_Loan a
        left join LGD_Calculation_Detail b on a.Nomor_Rekening = b.nomorRekening
        left join ms_ecl_akad_parameter c on a.Jenis_Akad = c.akad_code
        where a.Tanggal_Laporan=@PeriodeLaporan ${akadFilterOuter}
        group by a.Tanggal_Laporan,a.Stage
      ) a where TOTAL_PROJECTED_LOSS is not null
    `;

    const qDataLoss = await req.query(queryLoss);
    const totalProjectedLoss = qDataLoss.recordset.length > 0 ? (parseFloat(qDataLoss.recordset[0].TOTAL_PROJECTED_LOSS) || 0) : 0;

    let akadFilterAlert = "";
    if (akad && akad !== "ALL") {
      akadFilterAlert = "and a.jenisAkad=@Akad";
    }

    const queryAlert = `
      select sum(UNSECURED_FLOOR_ALERT) as UNSECURED_FLOOR_ALERT from (
        select
        count(*) as UNSECURED_FLOOR_ALERT
        ,a.tanggalLaporan
        from LGD_Calculation_Detail a
        where LGDRate <= base_lgd_unsecured and a.tanggalLaporan=@PeriodeLaporan ${akadFilterAlert}
        group by a.tanggalLaporan
      ) as t
    `;

    const qDataAlert = await req.query(queryAlert);
    const unsecuredFloorAlert = qDataAlert.recordset.length > 0 ? (parseInt(qDataAlert.recordset[0].UNSECURED_FLOOR_ALERT, 10) || 0) : 0;

    return {
      totalEad,
      projectedAvgLgd,
      totalProjectedLoss,
      unsecuredFloorAlert
    };
  } catch (error) {
    console.error("Failed to fetch LGD Executive Summary:", error);
    return { totalEad: 0, projectedAvgLgd: 0, totalProjectedLoss: 0, unsecuredFloorAlert: 0 };
  }
}

export async function getLgdProjectionWatchlist(akad: string, periode: string): Promise<WatchlistItem[]> {
  try {
    const pool = await getPool();

    // Map "ALL AKAD SYARIAH" to a null/empty filter or handle it in the query
    let query = `
      select 
      a.Nomor_Rekening
      ,b.Nama_Debitur 
      ,b.Parameter_1 as Deskripsi
      ,a.BakiDebet_Used_Unused as EAD
      ,c.lgd_method as Metode_LGD
      ,d.LGD * 100 as Proyeksi_LGD
      ,a.Stage as Status
      ,a.Jenis_Akad
      ,a.Tanggal_Laporan
      from EAD_For_Loan a
      left join kredit b on a.Nomor_Rekening = b.Nomor_rekening 
      left join ms_ecl_akad_parameter c on a.Jenis_Akad = c.akad_code
      left join LGD_Calculation d on a.Jenis_Akad = d.Jenis_Akad and a.Segmen = d.segmen
      where a.Bucket='4' and a.Tanggal_Laporan=@PeriodeLaporan
    `;

    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    if (akad && akad !== "ALL") {
      query += ` and a.Jenis_Akad=@Akad`;
      req.input("Akad", akad);
    }

    const qData = await req.query(query);

    return qData.recordset.map((row: any) => {
      const proyVal = parseFloat(row.Proyeksi_LGD) || 0;

      // Mengambil nilai EAD apa adanya sesuai instruksi ("ambil nilai apa ada nya saja")
      // Menambahkan formatting angka yang rapi (misal: 1,000,000) atau biarkan original
      const eadRaw = parseFloat(row.EAD) || 0;

      return {
        cif: row.Nomor_Rekening || "-",
        nama: row.Nama_Debitur || "-",
        deskripsi: row.Deskripsi || "-",
        ead: row.EAD ? `Rp ${eadRaw.toLocaleString('id-ID')}` : "-",
        metode: row.Metode_LGD || "-",
        proyeksi: `${proyVal.toFixed(1)}%`,
        status: `Stage ${row.Status || 1}`,
        isAlert: row.Metode_LGD === "Unsecured Floor" // Example logic based on mock
      };
    });

  } catch (error) {
    console.error("Failed to fetch LGD Watchlist data:", error);
    return []; // Return empty if error
  }
}

export interface DonutDataItem {
  name: string;
  value: number;
  fill: string;
}

export async function getLgdProjectionDonutData(akad: string, periode: string): Promise<DonutDataItem[]> {
  try {
    const pool = await getPool();

    // Pindahkan filter ke ON clause agar LEFT JOIN tetap mengembalikan semua lgd_method dari ms_ecl_akad_parameter
    let query = `
      select
      a.lgd_method
      ,count(b.Nomor_Rekening) as Nomor_Kontrak
      ,b.Jenis_Akad
      ,b.Tanggal_Laporan
      from ms_ecl_akad_parameter a
      left join EAD_For_Loan b on a.akad_code = b.Jenis_Akad and b.Tanggal_Laporan=@PeriodeLaporan
    `;

    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    if (akad && akad !== "ALL") {
      query += ` and b.Jenis_Akad=@Akad`;
      req.input("Akad", akad);
    }

    query += `
      where a.lgd_method is not null
      group by a.lgd_method, b.Jenis_Akad, b.Tanggal_Laporan
    `;

    const qData = await req.query(query);

    // Calculate total to get percentages
    const rawData = qData.recordset;
    let totalKontrak = 0;

    // Group by lgd_method
    const methodCounts: Record<string, number> = {};

    rawData.forEach((row: any) => {
      const count = parseInt(row.Nomor_Kontrak, 10) || 0;
      const method = row.lgd_method;

      if (!methodCounts[method]) {
        methodCounts[method] = 0;
      }
      methodCounts[method] += count;
      totalKontrak += count;
    });

    const colors = ["#3b82f6", "#10b981", "#059669", "#6366f1", "#ec4899", "#38bdf8", "#f59e0b"];
    let colorIdx = 0;

    const donutData: DonutDataItem[] = Object.keys(methodCounts).map(method => {
      const count = methodCounts[method];
      const percentage = totalKontrak > 0 ? (count / totalKontrak) * 100 : 0;

      const item = {
        name: method,
        value: parseFloat(percentage.toFixed(1)),
        fill: colors[colorIdx % colors.length]
      };

      colorIdx++;
      return item;
    });

    // If totalKontrak is 0, we can return empty or mock data. Let's return the empty/calculated array.
    return donutData.sort((a, b) => b.value - a.value);

  } catch (error) {
    console.error("Failed to fetch LGD Donut data:", error);
    return [];
  }
}
export interface ChartBData {
  ead: number;
  cashRecovery: number;
  selisihCashRecovery: number;
  collateralRecovery: number;
  selisihCollateralRecovery: number;
  nominalAsuransi: number;
  selisihAsuransi: number;
  directCostHaircut: number;
  selisihDcHaircut: number;
}

export async function getLgdProjectionChartBData(akad: string, periode: string): Promise<ChartBData> {
  try {
    const pool = await getPool();
    const akadFilterSimulasi = (akad && akad !== "ALL") ? `and Jenis_Akad=@Akad` : "";
    const akadFilterCash = (akad && akad !== "ALL") ? `and jenisAkad=@Akad` : "";

    let query = `
      ;with Simulasi as (
      select
      SUM(Baki_Debet) as EAD_Collateral
      ,SUM(Net_Agunan) as Collateral_Recovery
      ,SUM(Baki_Debet)-SUM(Net_Agunan) as Selisih_Collateral
      ,SUM(Baki_Debet) as EAD_DirectCost_Haircut
      ,SUM(isnull(Nominal_Haircut,0) + isnull(Nominal_Biaya,0)) as DirectCost_Haircut
      ,SUM(Baki_Debet) - (SUM(isnull(Nominal_Haircut,0) + isnull(Nominal_Biaya,0))) as Selisih_DirectCost_Haircut
      ,SUM(Baki_Debet) as EAD_Asuransi
      ,SUM(Nominal_Asuransi) as Asuransi
      ,SUM(Baki_Debet) - SUM(isnull(Nominal_Asuransi,0)) as Selisih_Asuransi
      from LGD_Collateral_Recovery
      where Tanggal_Laporan=@PeriodeLaporan ${akadFilterSimulasi}
      )
      ,Simulasi_Cash_Recovery as (
      select
      SUM(startDefaultBalance) as EAD_CashRecovery
      ,SUM(evaluationDateBalance) as Cash_Recovery
      ,sum(cashPaymentRecovery) as Selisih_CashRecovery
      from LGD_CashRecovery_Rate_Temp
      where tanggalLaporan=@PeriodeLaporan ${akadFilterCash}
      )
      
      select * from Simulasi, Simulasi_Cash_Recovery
    `;

    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    if (akad && akad !== "ALL") {
      req.input("Akad", akad);
    }


    const qData = await req.query(query);

    if (qData.recordset.length > 0) {
      const row = qData.recordset[0];
      return {
        ead: parseFloat(row.EAD_Collateral) || 0, // Fallback to EAD_Collateral as primary EAD
        cashRecovery: parseFloat(row.Cash_Recovery) || 0,
        selisihCashRecovery: parseFloat(row.Selisih_CashRecovery) || 0,
        collateralRecovery: parseFloat(row.Collateral_Recovery) || 0,
        selisihCollateralRecovery: parseFloat(row.Selisih_Collateral) || 0,
        nominalAsuransi: parseFloat(row.Asuransi) || 0,
        selisihAsuransi: parseFloat(row.Selisih_Asuransi) || 0,
        directCostHaircut: parseFloat(row.DirectCost_Haircut) || 0,
        selisihDcHaircut: parseFloat(row.Selisih_DirectCost_Haircut) || 0,
      };
    }

    return {
      ead: 0, cashRecovery: 0, selisihCashRecovery: 0, collateralRecovery: 0,
      selisihCollateralRecovery: 0, nominalAsuransi: 0, selisihAsuransi: 0,
      directCostHaircut: 0, selisihDcHaircut: 0
    };
  } catch (error: any) {
    console.error("Failed to fetch LGD Chart B data:", error);
    try {
      require('fs').writeFileSync('scratch/chartB_error.txt', error.toString() + "\n" + (error.stack || ""));
    } catch (e) { }
    return {
      ead: 0, cashRecovery: 0, selisihCashRecovery: 0, collateralRecovery: 0,
      selisihCollateralRecovery: 0, nominalAsuransi: 0, selisihAsuransi: 0,
      directCostHaircut: 0, selisihDcHaircut: 0
    };
  }
}
