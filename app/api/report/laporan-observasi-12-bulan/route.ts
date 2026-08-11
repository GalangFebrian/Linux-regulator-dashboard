import { NextResponse } from "next/server";
import { getLaporanObservasi12BulanFromDB } from "@/lib/laporan-observasi-12-bulan/services/observasi12BulanDb.service";
import ExcelJS from "exceljs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date") || "";
  const cetakDateParam = searchParams.get("cetakDate") || "";

  const reportData = await getLaporanObservasi12BulanFromDB(dateParam, cetakDateParam);
  const meta = reportData.meta || {};
  const populasi = reportData.populasiData;
  const realisasi = reportData.realisasiData;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Observasi 12 Bulan", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },  // A
    { width: 25 }, // B
    { width: 25 }, // C
    { width: 20 }, // D
    { width: 25 }, // E
    { width: 20 }, // F
    { width: 2 },  // G
  ];

  let row = 2;

  // Header
  sheet.mergeCells(`B${row}:F${row}`);
  const title1 = sheet.getCell(`B${row}`);
  title1.value = meta.bankName || "PT BANK SYARIAH XYZ";
  title1.font = { name: "Arial", size: 16, bold: true, color: { argb: "FF1E293B" } };
  title1.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title2 = sheet.getCell(`B${row}`);
  title2.value = "LAPORAN REKONSILIASI PENUTUPAN JENDELA OBSERVASI 12 BULAN";
  title2.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title3 = sheet.getCell(`B${row}`);
  title3.value = "(12-MONTH OBSERVATION MATURITY)";
  title3.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF64748B" } };
  title3.alignment = { horizontal: "center" };
  row += 3;

  // Metadata Box
  for (let r = row; r <= row + 3; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8F9FA" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 3 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }

  sheet.getCell(`B${row}`).value = "Modul Sistem";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.modulSistem}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.getCell(`B${row}`).value = "Tanggal Cetak";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.tanggalCetak}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.getCell(`B${row}`).value = "Tanggal Snapshot (T0)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.tanggalSnapshot}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.getCell(`B${row}`).value = "Batas Akhir Observasi";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.batasAkhirObservasi}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row += 4;

  // Section A: POPULASI OBSERVASI
  sheet.mergeCells(`B${row}:F${row}`);
  const secA = sheet.getCell(`B${row}`);
  secA.value = "A. POPULASI OBSERVASI";
  secA.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secA.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  // Table A Setup
  const tbARow = row;
  for (let r = row; r <= row + 4; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.border = {
        top: r === tbARow ? { style: "medium", color: { argb: "FFCBD5E1" } } : { style: "dashed", color: { argb: "FFE2E8F0" } },
        bottom: r === row + 4 ? { style: "medium", color: { argb: "FFCBD5E1" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "Total Rekening Awal (Snapshot)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = populasi?.totalRekeningAwal || 0;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: 'right' };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "Total Pengecualian (Excluded)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = populasi?.totalExcluded || 0;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: 'right' };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "  - Pelunasan Dipercepat (Early Payoff)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF64748B" }, italic: true };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = populasi?.rincianExcluded?.pelunasanDipercepat || 0;
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: 'right' };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "  - Pembatalan Fasilitas";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF64748B" }, italic: true };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = populasi?.rincianExcluded?.pembatalanFasilitas || 0;
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: 'right' };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "TOTAL VALID UNTUK BACKTESTING";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF047857" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = populasi?.totalValidBacktesting || 0;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF047857" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: 'right' };
  row += 4;

  // Section B: REALISASI DEFAULT
  sheet.mergeCells(`B${row}:F${row}`);
  const secB = sheet.getCell(`B${row}`);
  secB.value = "B. REALISASI DEFAULT";
  secB.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secB.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  // Table B Setup
  const tbBRow = row;
  for (let r = row; r <= row + 3; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.border = {
        top: r === tbBRow ? { style: "medium", color: { argb: "FFCBD5E1" } } : { style: "dashed", color: { argb: "FFE2E8F0" } },
        bottom: r === row + 3 ? { style: "medium", color: { argb: "FFCBD5E1" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "Tidak Mengalami Default (Non-Default)";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF0284C7" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `${(realisasi?.totalNonDefault || 0).toLocaleString('id-ID')} Rekening (${realisasi?.persentaseNonDefault || 0}%)`;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF0284C7" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "Mengalami Default (Hit Default)";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FFDC2626" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `${(realisasi?.totalDefault || 0).toLocaleString('id-ID')} Rekening (${realisasi?.persentaseDefault || 0}%)`;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "  - Karena Hit DPD > 90 Hari";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF64748B" }, italic: true };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = realisasi?.rincianAlasanDefault?.hitDpd90 || 0;
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "  - Karena Penurunan Kolektibilitas";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF64748B" }, italic: true };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = realisasi?.rincianAlasanDefault?.turunKolektibilitas || 0;
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  sheet.getCell(`E${row}`).numFmt = '#,##0';
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row += 3;

  // Pernyataan Kepatuhan Box
  sheet.mergeCells(`B${row}:F${row + 2}`);
  const kepatuhan = sheet.getCell(`B${row}`);
  kepatuhan.value = reportData.pernyataanKepatuhan;
  kepatuhan.font = { size: 9, italic: true, color: { argb: "FF0F766E" } };
  kepatuhan.alignment = { wrapText: true, vertical: "middle", horizontal: "center" };
  for (let r = row; r <= row + 2; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF0FDFA" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FF5EEAD4" } } : undefined,
        bottom: r === row + 2 ? { style: "thin", color: { argb: "FF5EEAD4" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FF5EEAD4" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FF5EEAD4" } } : undefined,
      };
    }
  }
  row += 4;

  const buffer = await workbook.xlsx.writeBuffer();

  const filenameDate = cetakDateParam || new Date().toISOString().split('T')[0];

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="LAPORAN REKONSILIASI PENUTUPAN JENDELA OBSERVASI 12 BULAN_${filenameDate}.xlsx"`
    }
  });
}
