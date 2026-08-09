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

export async function getLgdProjectionWatchlist(akad: string, periode: string): Promise<WatchlistItem[]> {
  try {
    const pool = await getPool();

    // Map "ALL AKAD SYARIAH" to a null/empty filter or handle it in the query
    let query = `
      select 
      Nomor_rekening
      ,b.Nama_Debitur 
      ,b.Parameter_1 as Deskripsi
      ,a.Outstanding as EAD
      ,c.lgd_method as Metode_LGD
      ,d.LGD * 100 as Proyeksi_LGD
      ,a.Stage as Status
      ,a.Jenis_Akad
      ,a.Tanggal_Laporan
      from CKPN_Final a
      left join kredit b on a.Nomor_Kontrak = b.Nomor_rekening 
      left join ms_ecl_akad_parameter c on a.Jenis_Akad = c.akad_code
      left join LGD_Calculation d on a.Jenis_Akad = d.Jenis_Akad and a.Segment = d.segmen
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
        cif: row.Nomor_rekening || "-",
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
      ,count(b.Nomor_Kontrak) as Nomor_Kontrak
      from ms_ecl_akad_parameter a
      left join CKPN_Final b on a.akad_code = b.Jenis_Akad and b.Tanggal_Laporan=@PeriodeLaporan
    `;

    const req = pool.request();
    req.input("PeriodeLaporan", periode);

    if (akad && akad !== "ALL") {
      query += ` and b.Jenis_Akad=@Akad`;
      req.input("Akad", akad);
    }

    query += `
      where a.lgd_method is not null
      group by a.lgd_method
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
