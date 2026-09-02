import { getPool } from "@/lib/db";
import { ReportRincianRecoveryLgdData, ReportRincianRecoveryLgdItem } from "@/lib/laporan-rincian-komponen-recovery-LGD/types/rincianRecoveryLgd";

export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `SELECT * FROM Ref_Dashboard_Theme where is_active='1'`;
    const result = await pool.request().query(query);
    if (result.recordset && result.recordset.length > 0) {
      return result.recordset[0];
    }
  } catch (error) {
    console.error("Failed to fetch theme", error);
  }
  return null;
}

export async function getRincianRecoveryLgdFromDB(
  akad?: string,
  searchQuery?: string
): Promise<ReportRincianRecoveryLgdData> {
  let bankName = "PT MADANI INTELSYSDATA";
  let tanggalPosisiData = "2026-08-31";

  const filterOptions = {
    akad: [
      { sandi: "MURABAHAH", keterangan: "MURABAHAH" },
      { sandi: "ISTISHNA", keterangan: "ISTISHNA" },
      { sandi: "MUSYARAKAH", keterangan: "MUSYARAKAH" }
    ]
  };

  let data: ReportRincianRecoveryLgdItem[] = [];

  try {
    const pool = await getPool();
    // Fetch Bank Name
    try {
      const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
      if (qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN) {
        bankName = qBank.recordset[0].KETERANGAN;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Tanggal Data
    try {
      const qDate = await pool.request().query(`select FORMAT(EOMONTH(DATEADD(m,-1,DateNow)), 'yyyy-MM-dd') as DateNow from Ref_CurrentDate`);
      if (qDate.recordset.length > 0 && qDate.recordset[0].DateNow) {
        tanggalPosisiData = qDate.recordset[0].DateNow;
      }
    } catch (e) {
      console.warn("Failed to fetch DateNow", e);
    }

    // Fetch Filter Akad
    try {
      const qAkad = await pool.request().query(`select SANDI,KETERANGAN from Ref_JenisAkad`);
      if (qAkad.recordset.length > 0) {
        filterOptions.akad = qAkad.recordset.map((row: any) => ({
          sandi: row.SANDI,
          keterangan: row.KETERANGAN
        }));
      }
    } catch (e) {
      console.warn("Failed to fetch Ref_JenisAkad", e);
    }

    // Fetch Data
    try {
      let queryStr = `
        select
          a.nomorRekening as No_Fasilitas,
          c.KETERANGAN as Akad,
          a.startDefaultBalance as EAD_Macet,
          a.pv_cash_recovery as Cash_Recovery,
          ISNULL(b.Nilai_Agunan,0) as Collateral,
          ISNULL(b.Haircut,0) as Haircut,
          ISNULL(b.Direct_Cost,0) as Direct_Cost,
          ISNULL(b.Net_Agunan,0) as Net_Agunan,
          ISNULL(a.totalRecovery,0) as Total_Net_Recovery
        from LGD_Calculation_Detail a
        left join LGD_Collateral_Recovery b on a.nomorRekening = b.Nomor_Rekening and b.Tanggal_Laporan = @tanggalPosisiData
        left join Ref_JenisAkad c on a.jenisAkad = c.SANDI
        where a.tanggalLaporan = @tanggalPosisiData
      `;

      const request = pool.request();
      request.input('tanggalPosisiData', tanggalPosisiData);

      if (akad && akad !== "ALL") {
        queryStr += ` and a.jenisAkad = @akad`;
        request.input('akad', akad);
      }

      if (searchQuery) {
        queryStr += ` and (a.nomorRekening LIKE @searchQuery)`;
        request.input('searchQuery', `%${searchQuery}%`);
      }

      queryStr += ` order by a.nomorRekening`;

      const qData = await request.query(queryStr);
      if (qData.recordset && qData.recordset.length > 0) {
        data = qData.recordset.map((row: any) => ({
          noFasilitas: row.No_Fasilitas || "",
          akad: row.Akad || "",
          eadMacet: row.EAD_Macet || 0,
          cashRecovery: row.Cash_Recovery || 0,
          collateral: row.Collateral || 0,
          haircut: row.Haircut || 0,
          directCost: row.Direct_Cost || 0,
          netAgunan: row.Net_Agunan || 0,
          totalNetRecovery: row.Total_Net_Recovery || 0
        }));
      }
    } catch (e) {
      console.warn("Failed to fetch real data", e);
    }
  } catch (e) {
    console.warn("Failed to connect to pool", e);
  }

  return {
    meta: {
      bankName,
      tanggalProses: tanggalPosisiData,
      tanggalPosisiData: tanggalPosisiData,
      tanggalCetak: new Date().toLocaleDateString("id-ID"),
      periodeEkstraksi: "31 Agustus 2026",
      scope: "Mutlak Stage 2 (Default)",
      filterOptions
    },
    data,
  };
}
