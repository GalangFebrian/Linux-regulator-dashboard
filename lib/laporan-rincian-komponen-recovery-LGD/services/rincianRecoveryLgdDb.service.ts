import { getPool } from "@/lib/db";
import { ReportRincianRecoveryLgdData, ReportRincianRecoveryLgdItem } from "@/lib/laporan-rincian-komponen-recovery-LGD/types/rincianRecoveryLgd";

export async function getThemeFromDB() {
  try {
    const pool = await getPool();
    const query = `select * from ref_dashboard_theme where is_active = true`;
    const result = await pool.query(query);
    if (result.rows && result.rows.length > 0) {
      return result.rows[0];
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
      const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
      if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
        bankName = qBank.rows[0].KETERANGAN;
      }
    } catch (e) {
      console.warn("Failed to fetch bank name", e);
    }

    // Fetch Tanggal Data
    try {
      const qDate = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate`);
      if (qDate.rows.length > 0 && qDate.rows[0].DateNow) {
        tanggalPosisiData = qDate.rows[0].DateNow;
      }
    } catch (e) {
      console.warn("Failed to fetch DateNow", e);
    }

    // Fetch Filter Akad
    try {
      const qAkad = await pool.query(`select sandi,keterangan from ref_jenisakad`);
      if (qAkad.rows.length > 0) {
        filterOptions.akad = qAkad.rows.map((row: any) => ({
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
          a.nomorrekening as no_fasilitas,
          c.keterangan as akad,
          a.startdefaultbalance as ead_macet,
          a.pv_cash_recovery as cash_recovery,
          coalesce(b.nilai_agunan,0) as collateral,
          coalesce(b.haircut,0) as haircut,
          coalesce(b.direct_cost,0) as direct_cost,
          coalesce(b.net_agunan,0) as net_agunan,
          coalesce(a.totalrecovery,0) as total_net_recovery
        from lgd_calculation_detail a
        left join lgd_collateral_recovery b on a.nomorrekening = b.nomor_rekening and b.tanggal_laporan = @tanggalPosisiData
        left join ref_jenisakad c on a.jenisakad = c.sandi
        where a.tanggallaporan = @tanggalPosisiData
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
      if (qData.rows && qData.rows.length > 0) {
        data = qData.rows.map((row: any) => ({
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
