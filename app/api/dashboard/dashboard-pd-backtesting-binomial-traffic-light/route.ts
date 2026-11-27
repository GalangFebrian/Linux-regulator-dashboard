import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import {
  getBinomialTrafficLightData,
  getCohortDetailForExport,
} from "@/lib/dashboard-pd-backtesting-binomial-traffic-light/services/binomialTrafficLightDb.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tanggalFilter = searchParams.get("tanggalFilter") || undefined;
  const segmen = searchParams.get("segmen") || undefined;
  const bucket = searchParams.get("bucket") || undefined;

  const reportData = await getBinomialTrafficLightData(tanggalFilter, segmen);
  const selectedSegmentOption = reportData.meta.availableSegments.find(
    (opt) => opt.id === reportData.meta.segmenProduk
  );
  const cohortRows = await getCohortDetailForExport(
    reportData.meta.tanggalPosisiData,
    selectedSegmentOption?.rawName || reportData.meta.segmenLabel,
    bucket
  );

  const workbook = new ExcelJS.Workbook();

  // Sheet 1: Binomial_Traffic_Light
  const sheet1 = workbook.addWorksheet("Binomial_Traffic_Light");
  sheet1.columns = [
    { width: 16 }, // Rating Bucket
    { width: 14 }, // Populasi (Ng)
    { width: 16 }, // Prediksi Default (Eg)
    { width: 16 }, // Aktual Default (Dg)
    { width: 15 }, // Selisih (D - E)
    { width: 18 }, // Rata-rata PD (%)
    { width: 18 }, // Realisasi ODR (%)
    { width: 16 }, // Deviasi (bps)
    { width: 18 }, // P-Value One-Tail
    { width: 18 }, // P-Value Two-Tail
    { width: 18 }, // Traffic Light
    { width: 22 }, // Keadilan Bagi Hasil
    { width: 55 }, // Kesimpulan Uji
  ];

  sheet1.getCell("A1").value = reportData.meta.bankName;
  sheet1.getCell("A1").font = { bold: true, size: 14 };
  sheet1.getCell("A2").value =
    "PD STATISTICAL BACKTESTING — BINOMIAL TRAFFIC LIGHT MATRIX (GRANULAR PER BUCKET)";
  sheet1.getCell("A2").font = { bold: true, size: 11 };

  sheet1.getCell("A4").value = `Periode Validasi (T0) : ${reportData.meta.tanggalPosisiData}`;
  sheet1.getCell("A5").value = `Cohort Origin (T-12)  : ${reportData.meta.tanggalCohortAwal}`;
  sheet1.getCell("A6").value = `Segmen Produk         : ${reportData.meta.segmenLabel}`;

  const headerRow = sheet1.getRow(8);
  headerRow.values = [
    "Rating Bucket",
    "Pop. (Ng)",
    "Prediksi Def (Eg)",
    "Aktual Def (Dg)",
    "Selisih (D - E)",
    "Rata-rata PD (%)",
    "Realisasi ODR (%)",
    "Deviasi (bps)",
    "P-Value One-Tail",
    "P-Value Two-Tail",
    "Traffic Light",
    "Keadilan Bagi Hasil",
    "Kesimpulan Uji",
  ];
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1F4E5A" },
    };
  });

  let rowIndex = 9;
  reportData.rows.forEach((item) => {
    const row = sheet1.getRow(rowIndex);
    row.getCell(1).value = item.ratingBucket;
    row.getCell(2).value = item.totalObligorN;
    row.getCell(2).numFmt = "#,##0";
    row.getCell(3).value = item.expectedDefaultE;
    row.getCell(3).numFmt = "#,##0.00";
    row.getCell(4).value = item.actualDefaultD;
    row.getCell(4).numFmt = "#,##0";
    row.getCell(5).value = item.varianceDefaultCount;
    row.getCell(5).numFmt = "+#,##0.00;-#,##0.00;0.00";
    row.getCell(6).value = item.avgPredictedPdPct / 100;
    row.getCell(6).numFmt = "0.00%";
    row.getCell(7).value = item.observedDefaultRatePct / 100;
    row.getCell(7).numFmt = "0.00%";
    row.getCell(8).value = item.varianceRateBps;
    row.getCell(8).numFmt = "+#,##0.00;-#,##0.00;0.00";
    row.getCell(9).value = item.pValueOneTailed;
    row.getCell(9).numFmt = "0.0000";
    row.getCell(10).value = item.pValueTwoTailed;
    row.getCell(10).numFmt = "0.0000";
    row.getCell(11).value = item.trafficLightStatus;
    row.getCell(12).value = item.shariaConservatismFlag;
    row.getCell(13).value = item.kesimpulanUji;

    const statusColor =
      item.trafficLightStatus === "RED"
        ? "FFDC2626"
        : item.trafficLightStatus === "AMBER"
        ? "FFD97706"
        : "FF059669";
    row.getCell(11).font = { bold: true, color: { argb: statusColor } };

    rowIndex++;
  });

  // Footer Weighted Total Row (BR-BIN-04)
  const totalRow = sheet1.getRow(rowIndex);
  totalRow.getCell(1).value = "TOTAL (WEIGHTED)";
  totalRow.getCell(2).value = reportData.summary.totalObligorN;
  totalRow.getCell(2).numFmt = "#,##0";
  totalRow.getCell(3).value = reportData.summary.totalExpectedDefaultE;
  totalRow.getCell(3).numFmt = "#,##0.00";
  totalRow.getCell(4).value = reportData.summary.totalActualDefaultD;
  totalRow.getCell(4).numFmt = "#,##0";
  totalRow.getCell(5).value = reportData.summary.totalVarianceDMinusE;
  totalRow.getCell(5).numFmt = "+#,##0.00;-#,##0.00;0.00";
  totalRow.getCell(6).value = reportData.summary.weightedAvgPdPct / 100;
  totalRow.getCell(6).numFmt = "0.00%";
  totalRow.getCell(7).value = reportData.summary.weightedOdrPct / 100;
  totalRow.getCell(7).numFmt = "0.00%";
  totalRow.getCell(8).value = reportData.summary.varianceRateBps;
  totalRow.getCell(8).numFmt = "+#,##0.00;-#,##0.00;0.00";
  totalRow.getCell(9).value = "-";
  totalRow.getCell(10).value = "-";
  totalRow.getCell(11).value =
    reportData.summary.statusCounts.red > 0
      ? `${reportData.summary.statusCounts.red} RED BUCKET`
      : reportData.summary.statusCounts.amber > 0
      ? `${reportData.summary.statusCounts.amber} AMBER BUCKET`
      : "ALL GREEN";
  totalRow.getCell(12).value =
    reportData.summary.statusCounts.red > 0 ||
    reportData.summary.statusCounts.amber > 0 ||
    reportData.summary.statusCounts.overConservative > 0
      ? "Review"
      : "Proporsional";
  totalRow.getCell(13).value = "Weighted Average Tie-Out (BR-BIN-04)";

  totalRow.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2E8F0" },
    };
  });

  // Sheet 2: Cohort_Detail_Accounts
  const sheet2 = workbook.addWorksheet("Cohort_Detail_Accounts");
  sheet2.columns = [
    { width: 15 }, // tgl_validasi
    { width: 16 }, // tgl_cohort_awal
    { width: 20 }, // no_rekening
    { width: 16 }, // segmen_produk
    { width: 16 }, // rating_bucket
    { width: 18 }, // predicted_pd_t12
    { width: 20 }, // is_actual_default_t0
    { width: 42 }, // default_trigger_reason
  ];

  const s2Header = sheet2.getRow(1);
  s2Header.values = [
    "tgl_validasi",
    "tgl_cohort_awal",
    "no_rekening",
    "segmen_produk",
    "rating_bucket",
    "predicted_pd_t12",
    "is_actual_default_t0",
    "default_trigger_reason",
  ];
  s2Header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1F4E5A" },
    };
  });

  cohortRows.forEach((acc, idx) => {
    const r = sheet2.getRow(idx + 2);
    r.getCell(1).value = acc.tglValidasi;
    r.getCell(2).value = acc.tglCohortAwal;
    r.getCell(3).value = acc.noRekening;
    r.getCell(4).value = acc.segmenProduk;
    r.getCell(5).value = acc.ratingBucket;
    r.getCell(6).value = acc.predictedPdT12;
    r.getCell(6).numFmt = "0.000000";
    r.getCell(7).value = acc.isActualDefaultT0;
    r.getCell(8).value = acc.defaultTriggerReason;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const suffix = bucket ? `_${bucket}` : "";
  const dateCompact = reportData.meta.tanggalPosisiData.replace(/-/g, "");
  const safeSegment = reportData.meta.segmenLabel.replace(/[^A-Za-z0-9]+/g, "_");
  const filename = `Audit_Binomial_${safeSegment}${suffix}_${dateCompact}.xlsx`;

  return new NextResponse(buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
