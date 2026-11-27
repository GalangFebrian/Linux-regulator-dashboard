import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getExecutivePdSummaryData } from "@/lib/dashboard-pd-backtesting-executive-summary/services/executivePdSummaryDb.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tanggalFilter = searchParams.get("tanggalFilter") || undefined;
  const dfMode = searchParams.get("dfMode") || undefined;

  const reportData = await getExecutivePdSummaryData(tanggalFilter, dfMode);
  const {
    meta,
    kpiGlobalCalibration,
    cohort12mSummary,
    shariaGovernance,
    actionRecommendationBanner,
  } = reportData;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Executive_PD_Summary");

  sheet.columns = [
    { width: 38 },
    { width: 24 },
    { width: 24 },
    { width: 52 },
  ];

  sheet.getCell("A1").value = meta.bankName;
  sheet.getCell("A1").font = { bold: true, size: 14 };
  sheet.getCell("A2").value =
    "PD STATISTICAL BACKTESTING — EXECUTIVE PD CALIBRATION & SHARIA GOVERNANCE SUMMARY";
  sheet.getCell("A2").font = { bold: true, size: 11 };

  sheet.getCell("A4").value = `Periode Uji (T0)    : ${meta.tanggalPosisiData}`;
  sheet.getCell("A5").value = `Cohort Awal (T-12)  : ${meta.tanggalCohortAwal}`;
  sheet.getCell("A6").value = `Mode Evaluasi (df)  : ${meta.dfMode}`;
  sheet.getCell("A7").value = `Snapshot Timestamp  : ${meta.generatedAt}`;

  const addSectionHeader = (rowNum: number, title: string) => {
    sheet.mergeCells(`A${rowNum}:D${rowNum}`);
    const cell = sheet.getCell(`A${rowNum}`);
    cell.value = title;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF287397" },
    };
  };

  // Section 1: KPI Kalibrasi Global
  addSectionHeader(9, "1. KPI STATUS KALIBRASI GLOBAL (PORTFOLIO-WIDE)");
  const s1Rows: Array<[string, string | number, string, string]> = [
    [
      "Status Uji Hosmer-Lemeshow",
      kpiGlobalCalibration.hosmerLemeshowStatus,
      "Alpha = 0.05",
      "ALL_PORTFOLIO",
    ],
    [
      "P-Value (Hosmer-Lemeshow)",
      kpiGlobalCalibration.hosmerLemeshowPValue ?? "-",
      "Syarat >= 0.05",
      "Holistik Lintas Bucket",
    ],
    [
      "Chi-Square Statistic",
      kpiGlobalCalibration.hosmerLemeshowChi2 ?? "-",
      `df = ${kpiGlobalCalibration.degreesOfFreedom} Desil`,
      meta.dfMode,
    ],
    [
      "Total Bucket Risiko Diuji",
      kpiGlobalCalibration.binomialTrafficLight.totalBuckets,
      "100.0%",
      "Uji Binomial Eksak",
    ],
    [
      "Bucket GREEN (Akurat/Konservatif)",
      kpiGlobalCalibration.binomialTrafficLight.green,
      `${(
        (kpiGlobalCalibration.binomialTrafficLight.green /
          Math.max(1, kpiGlobalCalibration.binomialTrafficLight.totalBuckets)) *
        100
      ).toFixed(1)}%`,
      "P-Value One-Tail > 0.05",
    ],
    [
      "Bucket AMBER (Pantau Siklus Depan)",
      kpiGlobalCalibration.binomialTrafficLight.amber,
      `${(
        (kpiGlobalCalibration.binomialTrafficLight.amber /
          Math.max(1, kpiGlobalCalibration.binomialTrafficLight.totalBuckets)) *
        100
      ).toFixed(1)}%`,
      "0.01 < P-Value One-Tail <= 0.05",
    ],
    [
      "Bucket RED (Wajib Rekalibrasi)",
      kpiGlobalCalibration.binomialTrafficLight.red,
      `${(
        (kpiGlobalCalibration.binomialTrafficLight.red /
          Math.max(1, kpiGlobalCalibration.binomialTrafficLight.totalBuckets)) *
        100
      ).toFixed(1)}%`,
      "P-Value One-Tail <= 0.01",
    ],
  ];

  s1Rows.forEach((vals, idx) => {
    const r = sheet.getRow(10 + idx);
    r.values = vals;
    r.getCell(1).font = { bold: true };
  });

  // Section 2: Ringkasan Cohort 12 Bulan
  addSectionHeader(18, "2. RINGKASAN COHORT 12 BULAN (T-12 -> T-0)");
  const s2Rows: Array<[string, number, string, string]> = [
    [
      "Total Performing Stage 1 (N)",
      cohort12mSummary.totalPerformingStage1T12,
      "Fasilitas",
      `Posisi ${meta.tanggalCohortAwal}`,
    ],
    [
      "Ekspektasi Default Prediksi (E)",
      cohort12mSummary.totalExpectedDefaultE,
      "Fasilitas",
      `Rata-rata PD: ${cohort12mSummary.avgPredictedPdPct.toFixed(2)}%`,
    ],
    [
      "Realisasi Default Aktual (D)",
      cohort12mSummary.totalActualDefaultD,
      "Fasilitas",
      `Observed Default Rate: ${cohort12mSummary.observedDefaultRatePct.toFixed(2)}%`,
    ],
    [
      "Selisih Default (D - E)",
      cohort12mSummary.varianceDMinusE,
      "Fasilitas",
      "Aktual minus Prediksi",
    ],
    [
      "Rasio Prediksi / Realisasi (E / D)",
      cohort12mSummary.predToActualRatio,
      "Ratio",
      "Koridor Seimbang: 0.85 - 1.20",
    ],
  ];

  s2Rows.forEach((vals, idx) => {
    const r = sheet.getRow(19 + idx);
    r.values = vals;
    r.getCell(1).font = { bold: true };
    if (idx === 0 || idx === 2) r.getCell(2).numFmt = "#,##0";
    else r.getCell(2).numFmt = "#,##0.00";
  });

  // Section 3: Kepatuhan Syariah & Rekomendasi Otomatis
  addSectionHeader(
    25,
    "3. KEPATUHAN SYARIAH, GOVERNANCE & REKOMENDASI AKSI OTOMATIS"
  );
  const s3Rows: Array<[string, string, string, string]> = [
    [
      "Bebas Riba & Gharar",
      shariaGovernance.realSectorProbabilityOnly ? "TERVERIFIKASI" : "REVIEW",
      "Sektor Riil",
      shariaGovernance.realSectorNote,
    ],
    [
      "Zero-Impact General Ledger",
      shariaGovernance.readOnlyZeroGlImpact ? "READ-ONLY" : "MUTASI GL",
      "Governance",
      shariaGovernance.glImpactNote,
    ],
    [
      "Keadilan Bagi Hasil Syariah",
      shariaGovernance.profitSharingFairnessStatus,
      `Ratio ${cohort12mSummary.predToActualRatio.toFixed(2)}`,
      shariaGovernance.fairnessNote,
    ],
    [
      "Rekomendasi Aksi Otomatis",
      actionRecommendationBanner.severity,
      actionRecommendationBanner.redBuckets || "-",
      `${actionRecommendationBanner.message} Aksi: ${actionRecommendationBanner.actionHint}`,
    ],
  ];

  s3Rows.forEach((vals, idx) => {
    const r = sheet.getRow(26 + idx);
    r.values = vals;
    r.getCell(1).font = { bold: true };
    r.getCell(4).alignment = { wrapText: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const dateCompact = meta.tanggalPosisiData.replace(/-/g, "");
  const filename = `Audit_Executive_PD_Summary_${meta.dfMode}_${dateCompact}.xlsx`;

  return new NextResponse(buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
