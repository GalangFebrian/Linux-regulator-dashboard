import { getPool } from "@/lib/db";
import { ReportOtomasiTriggerData } from "@/lib/laporan-otomasi-trigger-inspeksi/types/otomasiTrigger";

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
  return "2025-12-31"; // Fallback
}

export async function getLaporanOtomasiTriggerFromDB(
  periodeStart?: string,
  periodeEnd?: string
): Promise<ReportOtomasiTriggerData> {
  const pool = await getPool();

  const defaultPeriode = await getDefaultPeriode();
  const start = periodeStart || defaultPeriode;
  const end = periodeEnd || defaultPeriode;

  // Fetch Bank Name from ref_namabank
  const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
  const bankName = qBank.rows.length > 0 && qBank.rows[0].keterangan
    ? qBank.rows[0].keterangan
    : "PT BANK SYARIAH XYZ";

  const userQuery = `
    with detail as (
    select 
    a.tanggal_laporan as tanggal_posisidata
    ,a.jenis_akad
    ,count(b.no_rekening) as jumlah_tiketbaru
    ,b.inspection_status as status_penugasan
    ,sla_deadline as target_sla
    from kredit a
    left join tr_lgd_asset_inspection_trigger b on a.nomor_rekening = b.no_rekening
    where a.dpd > 90
    group by a.tanggal_laporan, a.jenis_akad, b.inspection_status, sla_deadline
    )
    
    select rek.total_rekeningnpf, tk.total_tiket
    , (rc.datenow + interval '1 day')::date as batas_awal
    , (rc.datenow + interval '8 days')::date as batas_akhir
    , substring(akad.keterangan from 7) as akad
    , jumlah_tiketbaru
    , status_penugasan
    , target_sla
    , to_char(a.tanggal_posisidata, 'YYYY-MM-DD') as tanggal_posisidata
    from detail a
    left join (select count(nomor_rekening) as total_rekeningnpf from kredit where dpd > 90 and to_char(tanggal_laporan, 'YYYY-MM-DD') between $1 and $2) rek on true
    left join (select sum(jumlah_tiketbaru) as total_tiket from detail) tk on true
    left join ref_jenisakad akad on a.jenis_akad = akad.sandi
    cross join (select datenow from ref_currentdate limit 1) rc
    where to_char(a.tanggal_posisidata, 'YYYY-MM-DD') between $1 and $2
  `;

  let meta = {
    bankName: bankName,
    tanggalPosisiData: "N/A",
    tanggalCetak: "06 Agustus 2026",
    mekanismeTrigger: "Automatic Event-Driven EOD Batch (NPF Kol 3-5)",
    totalRekeningNpf: 0,
    totalTiketOts: 0,
    batasWaktuSla: "N/A",
    wormSignature: "4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f",
    startDate: start,
    endDate: end,
  };
  let data: any[] = [];

  const formatDateId = (dateVal: string | Date | null | undefined) => {
    if (!dateVal || isNaN(new Date(dateVal).getTime())) return "";
    const dt = new Date(dateVal);
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const d = dt.getDate().toString().padStart(2, '0');
    return `${d} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  };

  try {
    const qData = await pool.query(userQuery, [start, end]);

    if (qData.rows && qData.rows.length > 0) {
      const firstRow = qData.rows[0];

      meta.totalRekeningNpf = Number(firstRow.total_rekeningnpf) || 0;
      meta.totalTiketOts = Number(firstRow.total_tiket) || 0;

      const tglPosisi = formatDateId(firstRow.tanggal_posisidata);
      if (tglPosisi) meta.tanggalPosisiData = tglPosisi;

      const endDateObj = new Date(end);
      const startSla = new Date(endDateObj.getFullYear(), endDateObj.getMonth() + 1, 1);
      const endSla = new Date(endDateObj.getFullYear(), endDateObj.getMonth() + 2, 0);

      const batasAwalStr = formatDateId(startSla);
      const batasAkhirStr = formatDateId(endSla);
      if (batasAwalStr && batasAkhirStr) {
        meta.batasWaktuSla = `${batasAwalStr} s.d ${batasAkhirStr}`;
      }

      data = qData.rows.map((row: any) => ({
        jenisAkad: row.akad || "-",
        jumlahTiketBaru: Number(row.jumlah_tiketbaru) || 0,
        statusPenugasan: row.status_penugasan || "-",
        targetSla: row.target_sla instanceof Date ? formatDateId(row.target_sla) : (row.target_sla != null ? String(row.target_sla) : "-"),
      }));
    }
  } catch (error) {
    console.error("Error executing otomasi trigger query:", error);
  }

  return {
    meta,
    data,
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
