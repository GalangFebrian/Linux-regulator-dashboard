import { NextResponse } from "next/server";
import { getLaporanAdjustedNrvFromDB } from "@/lib/laporan-adjusted-nrv/services/adjustedNrvDb.service";
import ExcelJS from "exceljs";

const formatCurrency = (value: number) => {
  return "Rp " + value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return "";
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const dt = new Date(dateStr);
  if (isNaN(dt.getTime())) return dateStr;
  return `${dt.getDate().toString().padStart(2, '0')} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";
  const printDateParam = searchParams.get("printDate") || new Date().toISOString().split('T')[0];

  const reportData = await getLaporanAdjustedNrvFromDB(periodeStart, periodeEnd);
  const meta = reportData.meta || {};
  const agr = reportData.agregasiData || {};
  const samp = reportData.sampleAudit;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Adjusted NRV", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },
    { width: 15 },
    { width: 40 },
    { width: 2 },
    { width: 38 },
    { width: 20 },
    { width: 2 },
  ];

  let row = 2;

  sheet.mergeCells(`B${row}:F${row}`);
  const title1 = sheet.getCell(`B${row}`);
  title1.value = meta.bankName || "PT BANK SYARIAH XYZ";
  title1.font = { name: "Arial", size: 16, bold: true, color: { argb: "FF1E293B" } };
  title1.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title2 = sheet.getCell(`B${row}`);
  title2.value = "LAPORAN FINAL PENYESUAIAN NILAI REALISASI BERSIH (ADJUSTED NRV)";
  title2.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title3 = sheet.getCell(`B${row}`);
  title3.value = "MODUL LGD - KONDISI ASET (SEKTOR RIIL)";
  title3.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF64748B" } };
  title3.alignment = { horizontal: "center" };
  row += 3;

  // Metadata Box
  for (let r = row; r <= row + 2; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8F9FA" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }

  sheet.getCell(`B${row}`).value = "Tanggal Posisi Data";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${periodeStart} s/d ${periodeEnd}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.getCell(`B${row}`).value = "Tanggal Cetak";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${formatDate(printDateParam)}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.getCell(`B${row}`).value = "Validasi Sistem";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.validasiSistem}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };
  row += 4;

  // SECTION A
  sheet.mergeCells(`B${row}:F${row}`);
  const secA = sheet.getCell(`B${row}`);
  secA.value = "A. AGREGASI EROSI NILAI PORTOFOLIO AGUNAN FISIK";
  secA.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secA.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  const startRowA = row;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = `Total Agunan Bermasalah (NPF) yang Diinspeksi : ${agr.totalAgunanDiinspeksi} Objek Agunan`;
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row += 2;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "1. Total Nilai Likuidasi Awal (Base NRV)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = formatCurrency(agr.totalBaseNrv);
  sheet.getCell(`E${row}`).font = { size: 9, bold: true };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "2. Total Erosi Fisik & Penalti Syariah";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `-${formatCurrency(agr.totalErosiFisik)}`;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "(Terdiri dari biaya Ujrah perbaikan, depresiasi kerusakan, scrap fallback, & write-off Non-Halal)";
  sheet.getCell(`B${row}`).font = { size: 8, italic: true, color: { argb: "FF94A3B8" } };
  row += 2;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "(=) FINAL ADJUSTED NRV (Nilai Siap Pakai)";
  sheet.getCell(`B${row}`).font = { size: 10, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`B${row}`).border = { top: { style: "thick", color: { argb: "FFCBD5E1" } } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = formatCurrency(agr.finalAdjustedNrv);
  sheet.getCell(`E${row}`).font = { size: 11, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`E${row}`).border = { top: { style: "thick", color: { argb: "FFCBD5E1" } } };
  row += 2;

  // Catatan Audit
  sheet.mergeCells(`B${row}:F${row + 2}`);
  const catCell = sheet.getCell(`B${row}`);
  for (let r = row; r <= row + 2; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: c === 2 ? { style: "thick", color: { argb: "FF3B82F6" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }
  catCell.value = {
    richText: [
      { font: { size: 9, bold: true, color: { argb: "FF334155" } }, text: "*Catatan Audit:\n" },
      { font: { size: 9, color: { argb: "FF475569" } }, text: `Persentase depresiasi fisik portofolio secara agregat adalah sebesar ${agr.persentaseDepresiasi}%. Nilai ${formatCurrency(agr.finalAdjustedNrv)} inilah yang akan didistribusikan ke Modul Alokasi dan Discounted Cash Flow (DCF).` }
    ]
  };
  catCell.alignment = { vertical: "top", wrapText: true };
  row += 3;

  const endRowA = row;
  for (let r = startRowA; r <= endRowA; r++) {
    sheet.getCell(r, 2).border = { ...sheet.getCell(r, 2).border, left: { style: "thin", color: { argb: "FFCBD5E1" } } };
    sheet.getCell(r, 6).border = { ...sheet.getCell(r, 6).border, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
  }
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(startRowA, c).border = { ...sheet.getCell(startRowA, c).border, top: { style: "thin", color: { argb: "FFCBD5E1" } } };
    sheet.getCell(endRowA, c).border = { ...sheet.getCell(endRowA, c).border, bottom: { style: "thin", color: { argb: "FF1E293B" } } };
  }
  row += 4;

  // SECTION B
  sheet.mergeCells(`B${row}:F${row}`);
  const secB = sheet.getCell(`B${row}`);
  secB.value = "B. UJI PETIK INTEGRITAS (ZERO-FLOOR VALIDATION SAMPLE)";
  secB.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secB.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  const startRowB = row;
  for (let r = startRowB; r <= startRowB + 14; r++) {
    for (let c = 2; c <= 6; c++) {
      sheet.getCell(r, c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
    }
  }

  // Left col: Agunan ID, Jenis, Status. Right col: Kalkulasi
  const topOfGrid = row;

  // ROW 1
  sheet.getCell(`B${row}`).value = "Agunan ID";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FFB45309" } };
  sheet.getCell(`C${row}`).value = `: ${samp.agunanId}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF78350F" } };
  sheet.getCell(`B${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };

  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = "Kalkulasi Depresiasi:";
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, underline: true, color: { argb: "FF78350F" } };
  row++;

  // ROW 2
  sheet.getCell(`B${row}`).value = "Jenis Aset";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FFB45309" } };
  sheet.getCell(`C${row}`).value = `: ${samp.jenisAset}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF78350F" } };
  sheet.getCell(`B${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };

  sheet.getCell(`E${row}`).value = "- Base NRV (Nilai Appraisal Awal)";
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FFB45309" } };
  sheet.getCell(`F${row}`).value = `: ${formatCurrency(samp.baseNrv)}`;
  sheet.getCell(`F${row}`).font = { size: 9, bold: true, color: { argb: "FF78350F" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "left" };
  sheet.getCell(`F${row}`).alignment = { horizontal: "left" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  row++;

  // ROW 3
  sheet.getCell(`B${row}`).value = "Status Syariah";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FFB45309" } };
  sheet.getCell(`C${row}`).value = `: ${samp.statusSyariah}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };
  sheet.getCell(`B${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };

  sheet.getCell(`E${row}`).value = "- Estimasi Ujrah + Material Perbaikan";
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FFB45309" } };
  sheet.getCell(`F${row}`).value = `: ${formatCurrency(samp.estimasiBiaya)}`;
  sheet.getCell(`F${row}`).font = { size: 9, bold: true, color: { argb: "FF78350F" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "left" };
  sheet.getCell(`F${row}`).alignment = { horizontal: "left" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "dashed", color: { argb: "FFFCD34D" } } };
  row += 2;

  // Yellow solid line separator
  for (let c = 2; c <= 6; c++) sheet.getCell(row, c).border = { top: { style: "thin", color: { argb: "FFFCD34D" } } };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "Eksekusi Engine:";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF78350F" } };
  row++;

  sheet.mergeCells(`B${row}:F${row + 1}`);
  sheet.getCell(`B${row}`).value = samp.keteranganEksekusi;
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF92400E" } };
  sheet.getCell(`B${row}`).alignment = { vertical: "top", wrapText: true };
  row += 2;

  // Inner Box for Engine Result
  for (let r = row; r <= row + 2; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFFDE68A" } } : undefined,
        bottom: r === row + 2 ? { style: "thin", color: { argb: "FFFDE68A" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFFDE68A" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFFDE68A" } } : undefined,
      };
    }
  }

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "Erosi Nilai Diakui";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF334155" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `=${formatCurrency(samp.erosiNilaiDiakui)}`;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  for (let c = 2; c <= 6; c++) sheet.getCell(row, c).border = { ...sheet.getCell(row, c).border, bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "Final Adjusted NRV";
  sheet.getCell(`B${row}`).font = { size: 10, bold: true, color: { argb: "FF1E293B" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `=${formatCurrency(samp.finalAdjustedNrv)}`;
  sheet.getCell(`E${row}`).font = { size: 10, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = samp.statusValidasi;
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };
  sheet.getCell(`B${row}`).alignment = { horizontal: "right" };

  const endRowB = row;

  // Draw border for B
  for (let r = startRowB; r <= endRowB; r++) {
    sheet.getCell(r, 2).border = { ...sheet.getCell(r, 2).border, left: { style: "thin", color: { argb: "FFFDE047" } } };
    sheet.getCell(r, 6).border = { ...sheet.getCell(r, 6).border, right: { style: "thin", color: { argb: "FFFDE047" } } };
  }
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(startRowB, c).border = { ...sheet.getCell(startRowB, c).border, top: { style: "thin", color: { argb: "FFFDE047" } } };
    sheet.getCell(endRowB, c).border = { ...sheet.getCell(endRowB, c).border, bottom: { style: "thin", color: { argb: "FFFDE047" } } };
  }
  row += 3;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "Powered by PT Madani Intelsysdata";
  sheet.getCell(`B${row}`).font = { size: 8, bold: true, color: { argb: "FF64748B" } };
  sheet.getCell(`B${row}`).alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = `System Hash / WORM Signature: ${meta.wormSignature}`;
  sheet.getCell(`B${row}`).font = { size: 7, color: { argb: "FF94A3B8" } };
  sheet.getCell(`B${row}`).alignment = { horizontal: "center" };

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `LAPORAN PENILAIAN JAMINAN & ADJUSTED NRV (NON-PERFORMING FINANCING)_${printDateParam}.xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
