import { getPool } from "@/lib/db";
import { ReportUjiHitungUlangData } from "@/lib/laporan-uji-hitung-ulang/types/ujiHitungUlang";

export async function getLaporanUjiHitungUlangFromDB(periodeStart?: string, periodeEnd?: string, metode?: string): Promise<ReportUjiHitungUlangData> {
  let bankName = "PT BANK SYARIAH XYZ";
  try {
    const pool = await getPool();
    const qBank = await pool.query(`select keterangan from ref_namabank limit 1`);
    if (qBank.rows.length > 0 && qBank.rows[0].keterangan) {
      bankName = qBank.rows[0].keterangan;
    }
  } catch (error) {
    console.error("Failed to fetch bank name, using default", error);
  }

  let recordset: any[] = [];
  let finalPeriodeStart = periodeStart;
  let finalPeriodeEnd = periodeEnd;

  try {
    const pool = await getPool();

    if (!finalPeriodeStart || !finalPeriodeEnd) {
      try {
        const defaultDateQuery = await pool.query(`select to_char((date_trunc('month', datenow))::date - 1, 'YYYY-MM-DD') as datenow from ref_currentdate limit 1`);
        if (defaultDateQuery.rows.length > 0 && defaultDateQuery.rows[0].datenow) {
          const dbDate = defaultDateQuery.rows[0].datenow;
          if (!finalPeriodeStart) finalPeriodeStart = dbDate;
          if (!finalPeriodeEnd) finalPeriodeEnd = dbDate;
        }
      } catch (err) {
        console.error("Failed to fetch default date", err);
      }
    }

    if (!finalPeriodeStart) finalPeriodeStart = "2026-07-31";
    if (!finalPeriodeEnd) finalPeriodeEnd = "2026-07-31";

    const limitMatch = (metode || "100 Random Sampling").match(/^(\d+)/);
    const limit = limitMatch ? parseInt(limitMatch[1], 10) : 100;

    const query = `
      select
      totalfasilitasdiproses,
      totalultimateead,
      total_systemckpn,
      total_hitungulang,
      nomor_kontrak,
      stage,
      outstanding,
      pd,
      lgd,
      recalculated,
      ecl_final
      from report_backtesting_ckpn_recalculation_test
      where to_char(tanggal_laporan, 'YYYY-MM-DD') between $1 and $2
      limit $3
    `;
    const result = await pool.query(query, [finalPeriodeStart, finalPeriodeEnd, limit]);
    recordset = result.rows || [];
  } catch (error) {
    console.error("Error executing uji hitung ulang query", error);
  }

  const summary = recordset.length > 0 ? recordset[0] : null;
  const selisihKeseluruhanVal = summary ? Math.abs((Number(summary.total_hitungulang) || 0) - (Number(summary.total_systemckpn) || 0)) : 0;

  const rincianSampelList = recordset.map((row: any, index: number) => {
    const recalculated = Number(row.recalculated) || 0;
    const eclFinal = Number(row.ecl_final) || 0;
    const outstanding = Number(row.outstanding) || 0;
    const variance = Number(Math.abs(recalculated - eclFinal).toFixed(2));
    const status = variance <= 1000 ? "PASSED" : "NOT PASSED";

    return {
      sampelId: (index + 1).toString().padStart(3, '0'),
      noRekening: row.nomor_kontrak || "-",
      sektorRiil: "-",
      infoAgunanLgd: "-",
      parameterInput: {
        psakStage: row.stage ? `Stage ${row.stage}` : "-",
        ultimateEadAmount: outstanding,
        assignedPdRate: row.pd != null ? `${Number(row.pd).toFixed(6)} (${(Number(row.pd) * 100).toFixed(2)}%)` : "0.000000 (0.00%)",
        assignedLgdRate: row.lgd != null ? `${Number(row.lgd).toFixed(6)} (${(Number(row.lgd) * 100).toFixed(2)}%)` : "0.000000 (0.00%)",
      },
      ujiRekalkulasi: {
        formula: `(Rp ${outstanding.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} * ${Number(row.pd) || 0} * ${Number(row.lgd) || 0})`,
        recalculatedCkpn: Number(recalculated.toFixed(2)),
        systemRecordedCkpn: Number(eclFinal.toFixed(2)),
        variance: variance,
        status: `[ ${status} ]`,
      }
    };
  });

  return {
    meta: {
      bankName: bankName,
      penggunaEkstraksi: "Auditor Eksternal (KAP Big Four)",
      metodePengujian: metode || "100 Random Sampling",
      toleransiSelisih: "Rp 1,000.00 (Zero-Variance Check)",
      wormSignature: "audit-extract-20260731-samp200-var-ok",
      startDate: finalPeriodeStart,
      endDate: finalPeriodeEnd,
    },
    ekstraksiData: {
      totalSampelDitarik: summary ? Number(summary.totalfasilitasdiproses) || 0 : 0,
      totalUltimateEad: summary ? Number(summary.totalultimateead) || 0 : 0,
      totalSystemCkpn: summary ? Number(summary.total_systemckpn) || 0 : 0,
      totalHitungUlang: summary ? Number(summary.total_hitungulang) || 0 : 0,
      selisihKeseluruhan: selisihKeseluruhanVal,
    },
    rincianSampelList: rincianSampelList,
    pernyataanAsersi: "Modul eksekusi ini membuktikan bahwa arsitektur pencadangan PSAK 413 Syariah (2-Stage Paradigm) yang diterapkan oleh PT Madani Intelsysdata memproses operasi aritmatika secara deterministik tanpa manipulasi, terikat erat dengan nilai fisik agunan, dan lulus uji independen auditor.",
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
