import { getPool } from "@/lib/db";
import { ReportOtomasiTriggerData } from "@/lib/laporan-otomasi-trigger-inspeksi/types/otomasiTrigger";
import sql from "mssql";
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

  // Fetch Bank Name from Ref_NamaBank
  const qBank = await pool.request().query(`SELECT TOP 1 KETERANGAN FROM Ref_namabank`);
  const bankName = qBank.recordset.length > 0 && qBank.recordset[0].KETERANGAN
    ? qBank.recordset[0].KETERANGAN
    : "PT BANK SYARIAH XYZ";

  const userQuery = `
    ;with detail as (
    select 
    a.Tanggal_Laporan as Tanggal_PosisiData
    ,a.jenis_akad
    ,COunt(b.no_rekening) as Jumlah_TiketBaru
    ,b.inspection_status as Status_Penugasan
    , sla_deadline as target_SLA
    from Kredit A
    left join tr_lgd_asset_inspection_trigger B on a.Nomor_Rekening = b.no_rekening
    ,Ref_CurrentDate    
    where a.DPD > 90
    group by Tanggal_Laporan, a.Jenis_Akad,inspection_status,sla_deadline
    
    )
    
    select rek.total_rekeningNPF,tk.Total_Tiket
    , Dateadd(day,1,DateNow) as Batas_Awal -- 1 hari setelah tgl cetak
    , Dateadd(day,8,DateNow) as Batas_Akhir -- 7 hari setelah tgl cetak
    ,STUFF(akad.KETERANGAN,1,6,'') as Akad
    ,Jumlah_TiketBaru
    ,Status_Penugasan
    ,target_SLA
    ,Tanggal_PosisiData
    from detail A
    left join (select count(Nomor_Rekening) as total_rekeningNPF from Kredit where DPD > 90 and Tanggal_Laporan BETWEEN @periodeStart AND @periodeEnd) rek on 1=1
    left join (select SUM(Jumlah_TiketBaru) as Total_Tiket from detail) tk on 1=1
    left join Ref_JenisAkad akad on a.Jenis_Akad = akad.SANDI
    ,Ref_CurrentDate
    where a.Tanggal_PosisiData BETWEEN @periodeStart AND @periodeEnd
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

  const formatDateId = (dateObj: Date | null | undefined) => {
    if (!dateObj || isNaN(new Date(dateObj).getTime())) return "";
    const dt = new Date(dateObj);
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const d = dt.getDate().toString().padStart(2, '0');
    return `${d} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  };

  try {
    const qData = await pool.request()
      .input("periodeStart", sql.Date, new Date(start))
      .input("periodeEnd", sql.Date, new Date(end))
      .query(userQuery);

    if (qData.recordset && qData.recordset.length > 0) {
      const firstRow = qData.recordset[0];

      meta.totalRekeningNpf = firstRow.total_rekeningNPF || 0;
      meta.totalTiketOts = firstRow.Total_Tiket || 0;

      const tglPosisi = formatDateId(firstRow.Tanggal_PosisiData);
      if (tglPosisi) meta.tanggalPosisiData = tglPosisi;

      const endDateObj = new Date(end);
      const startSla = new Date(endDateObj.getFullYear(), endDateObj.getMonth() + 1, 1);
      const endSla = new Date(endDateObj.getFullYear(), endDateObj.getMonth() + 2, 0);

      const batasAwalStr = formatDateId(startSla);
      const batasAkhirStr = formatDateId(endSla);
      if (batasAwalStr && batasAkhirStr) {
        meta.batasWaktuSla = `${batasAwalStr} s.d ${batasAkhirStr}`;
      }

      data = qData.recordset.map(row => ({
        jenisAkad: row.Akad || "-",
        jumlahTiketBaru: Number(row.Jumlah_TiketBaru) || 0,
        statusPenugasan: row.Status_Penugasan || "-",
        targetSla: row.target_SLA instanceof Date ? formatDateId(row.target_SLA) : (row.target_SLA != null ? String(row.target_SLA) : "-"),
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
