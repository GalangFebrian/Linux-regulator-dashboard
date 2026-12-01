import { getPool } from "@/lib/db";
import { ReportKepatuhanSyariahData } from "@/lib/laporan-kepatuhan-syariah/types/kepatuhanSyariah";

export async function getLaporanKepatuhanSyariahFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportKepatuhanSyariahData> {
  const pool = await getPool();

  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT BANK SYARIAH XYZ";

  let start = periodeStart;
  let end = periodeEnd;

  if (!start || !end) {
    try {
      const qDefault = await pool.query(`
        select to_char(max(b.tanggal_laporan), 'YYYY-MM-DD') as maxdate 
        from tr_lgd_asset_inspection_trigger a
        left join source_lgd_collateral_recovery b on a.no_rekening = b.nomor_rekening and a.no_agunan = b.kode_registeragunan
        where coalesce(a.status_halal, '') != ''
      `);

      if (qDefault.rows.length > 0 && qDefault.rows[0].maxdate) {
        start = String(qDefault.rows[0].maxdate);
        end = start;
      } else {
        start = "2026-07-31";
        end = "2026-07-31";
      }
    } catch (e) {
      console.error("Failed to fetch default date for kepatuhan syariah:", e);
      start = "2026-07-31";
      end = "2026-07-31";
    }
  }

  const userQuery = `
    select 
    a.status_halal as status_kepatuhan
    ,a.kategori_pelanggaran as kategori_pelanggaran
    ,count(b.kode_registeragunan) as jumlah_aset
    ,sum(nilai_agunan) as input_nrv
    ,sum(coalesce(nominal_haircut, 0) + coalesce(nominal_biaya, 0) + coalesce(nominal_vintage, 0)) as penalty_syariah
    ,sum(coalesce(case when effectivecollateralvalue < 0 then 0 else effectivecollateralvalue end, 0)) as cleansed_nrv
    ,to_char(b.tanggal_laporan, 'YYYY-MM-DD') as tanggal_laporan
    from tr_lgd_asset_inspection_trigger a
    left join source_lgd_collateral_recovery b on a.no_rekening = b.nomor_rekening and a.no_agunan = b.kode_registeragunan
    where coalesce(a.status_halal, '') != '' and to_char(b.tanggal_laporan, 'YYYY-MM-DD') between $1 and $2
    group by a.status_halal, a.kategori_pelanggaran, b.tanggal_laporan
  `;

  let data: any[] = [];
  try {
    const qData = await pool.query(userQuery, [start, end]);

    data = qData.rows.map((row: any) => ({
      statusKepatuhan: row.status_kepatuhan || "-",
      kategoriPelanggaran: row.kategori_pelanggaran || "-",
      jumlahAset: Number(row.jumlah_aset) || 0,
      inputNrv: Number(row.input_nrv) || 0,
      penaltiSyariah: Number(row.penalty_syariah) || 0,
      cleansedNrv: Number(row.cleansed_nrv) || 0,
      tanggalLaporan: row.tanggal_laporan || "-",
    }));
  } catch (e) {
    console.error("Failed to fetch kepatuhan syariah data:", e);
  }

  const tglData = data.length > 0 && data[0].tanggalLaporan !== "-"
    ? data[0].tanggalLaporan
    : start;

  return {
    meta: {
      bankName: bankName,
      tanggalPosisiData: tglData,
      tanggalCetak: new Date().toISOString().split("T")[0],
      distribusi: "Direktur Manajemen Risiko, Dewan Pengawas Syariah (DPS)",
      wormSignature: "5d6e7f8a9b0c-DPS-ALERT-HALAL-CHECK-20260731",
      startDate: start,
      endDate: end,
    },
    data: data,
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
