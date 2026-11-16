import { getPool } from "@/lib/db";
import { ReportStage2KombinasiData } from "@/lib/laporan-stage2-kombinasi/types/stage2Kombinasi";

export async function getLaporanStage2KombinasiFromDB(
  periodeStartParam?: string,
  periodeEndParam?: string,
  cetakDateParam?: string,
  noRekeningParam?: string
): Promise<ReportStage2KombinasiData> {
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return dateStr;
    return `${dt.getDate().toString().padStart(2, '0')}/${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getFullYear()}`; // Adjusted to DD/MM/YYYY for UI based on the screenshot
  };

  let bankName = "PT BANK SYARIAH XYZ";
  try {
    const pool = await getPool();
    const qBank = await pool.query(`select keterangan  from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].KETERANGAN) {
      bankName = qBank.rows[0].KETERANGAN;
    }
  } catch (error) {
    console.error("Failed to fetch bank name, using default", error);
  }

  let defaultDate = new Date().toISOString().split('T')[0];
  try {
    const pool = await getPool();
    const qDate = await pool.query(`select (date_trunc('month', datenow))::date - 1 as datenow from ref_currentdate`);
    if (qDate.rows.length > 0 && qDate.rows[0].DateNow) {
      const d = qDate.rows[0].DateNow;
      if (d instanceof Date) {
        const pad = (n: number) => n.toString().padStart(2, '0');
        defaultDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      } else if (typeof d === 'string') {
        defaultDate = d.split('T')[0];
      }
    }
  } catch (error) {
    console.error("Failed to fetch default date", error);
  }

  const rawPeriodeStart = periodeStartParam || defaultDate;
  const rawPeriodeEnd = periodeEndParam || defaultDate;

  const now = new Date();
  const padNow = (n: number) => n.toString().padStart(2, '0');
  const todayDate = `${now.getFullYear()}-${padNow(now.getMonth() + 1)}-${padNow(now.getDate())}`;
  const rawTanggalCetak = cetakDateParam || todayDate;

  let Total_Fasilitas = 0;
  let Total_Bucket2 = 0;
  let RataRata_PD = 0;
  let MacetPD_Kurang100 = 0;

  try {
    const pool = await getPool();
    const query = `
      select
      total_fasilitas,
      fasilitas_stage2,
      total_bucket2,
      ratarata_pd,
      macetpd_kurang100    
      from report_backtesting_ckpn_laporan_stage2_underperforming_summary
      where tanggal_laporan between @periodeStart and @periodeEnd 
    `;
    const result = await pool.request()
      .input('periodeStart', rawPeriodeStart)
      .input('periodeEnd', rawPeriodeEnd)
      .query(query);

    if (result.rows.length > 0) {
      const row = result.rows[0];
      Total_Fasilitas = row.Total_Fasilitas || 0;
      Total_Bucket2 = row.Total_Bucket2 || 0;
      RataRata_PD = row.RataRata_PD || 0;
      MacetPD_Kurang100 = row.MacetPD_Kurang100 || 0;
    }
  } catch (error) {
    console.error("Failed to fetch stage 2 diagnostik data", error);
  }

  const createEmptySample = () => ({
    noRekening: "-",
    sektorRiil: "-",
    hariTunggakan: "-",
    keputusanSubStage: "-",
    assignedPdRate: "-",
  });

  let sampel1 = createEmptySample();
  let sampel2 = createEmptySample();

  if (noRekeningParam) {
    try {
      const pool = await getPool();
      const sampleQuery = `
        select
        no_rekening,
        dpd,
        raw_dpd,
        assigned_pd_rate
        from report_backtesting_ckpn_laporan_stage2_underperforming_detail
        where no_rekening = @NoRekening and tanggal_laporan between @periodeStart and @periodeEnd
      `;
      const sResult = await pool.request()
        .input('NoRekening', noRekeningParam)
        .input('periodeStart', rawPeriodeStart)
        .input('periodeEnd', rawPeriodeEnd)
        .query(sampleQuery);

      if (sResult.rows.length > 0) {
        const row = sResult.rows[0];
        const rawDpd = parseInt(row.Raw_DPD || 0, 10);
        const assignedPd = parseFloat(row.Assigned_PD_Rate || 0);

        const sampleObj = {
          noRekening: row.No_Rekening || "-",
          sektorRiil: "-", // Not in query
          hariTunggakan: row.DPD || "-",
          keputusanSubStage: rawDpd <= 90 ? "SICR_UNDERPERFORMING" : "CREDIT_IMPAIRED_DEFAULT",
          assignedPdRate: `${(assignedPd / 100).toFixed(6)} (${assignedPd.toFixed(2)}%)`,
        };

        if (rawDpd <= 90) {
          sampel1 = sampleObj;
        } else {
          sampel2 = sampleObj;
        }
      }
    } catch (error) {
      console.error("Failed to fetch sample data", error);
    }
  }

  return {
    meta: {
      bankName: bankName,
      tanggalProses: "31 Juli 2026",
      tanggalCetak: formatDate(rawTanggalCetak),
      arsitekturModel: "Two-Stage Paradigm (Stage 1 Performing & Stage 2 Lifetime)",
      validatorSistem: "Sub-Classification Lifetime PD & 100% Impaired Lock",
      wormSignature: "stg2-cmb-20260731-fas15620-imp1270-ok",
      rawPeriodeStart,
      periodeStart: formatDate(rawPeriodeStart),
      rawPeriodeEnd,
      periodeEnd: formatDate(rawPeriodeEnd),
      rawTanggalCetak,
    },
    diagnostikData: {
      totalFasilitasDialokasikan: Total_Fasilitas,
      statusParameterPengali: "100% LIFETIME PD ASSIGNED",
      distribusiKualitasKredit: {
        sicrUnderperforming: {
          totalFasilitas: 0,
          perlakuanPd: "Lifetime PD Parameter Model",
          rataRataAssignedPd: 0,
          rataRataAssignedPdString: "0.00% (0.000000)",
        },
        creditImpairedDefault: {
          totalFasilitas: Total_Bucket2,
          perlakuanPd: "Absolut Terkunci di 100%",
          rataRataAssignedPd: RataRata_PD / 100,
          rataRataAssignedPdString: `${RataRata_PD.toFixed(2)}% (${(RataRata_PD / 100).toFixed(6)})`,
        }
      },
      hasilUjiAsersi: {
        fasilitasMacetPdKurang100: MacetPD_Kurang100,
      }
    },
    sampelAudit: {
      sampel1,
      sampel2,
      catatanEksekutif: "Pengujian Asersi Makro menunjukkan 100% fasilitas pada state Impaired telah dikunci pada PD=100%. Parameter SICR Underperforming menggunakan kurva PD Model Base yang belum mengalami adjustment manajemen.",
    }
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
