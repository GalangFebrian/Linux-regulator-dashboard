import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getLaporanStage2KombinasiFromDB } from "@/lib/laporan-stage2-kombinasi/services/stage2KombinasiDb.service";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";
  const cetakDate = searchParams.get("cetakDate") || "";
  const noRekening = searchParams.get("noRekening") || "";

  const data = await getLaporanStage2KombinasiFromDB(periodeStart, periodeEnd, cetakDate, noRekening);
  const meta = data.meta || {};
  const diagnostik = data.diagnostikData;
  const sampel = data.sampelAudit;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Stage 2 Kombinasi", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },
    { width: 20 },
    { width: 25 },
    { width: 2 },
    { width: 20 },
    { width: 25 },
    { width: 2 },
  ];

  const setRowBg = (rowNum: number, color: string) => {
    const row = sheet.getRow(rowNum);
    for (let c = 2; c <= 6; c++) {
      row.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
    }
  };

  const drawBorder = (rowStart: number, rowEnd: number, colStart: number, colEnd: number) => {
    for (let r = rowStart; r <= rowEnd; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        const cell = sheet.getCell(r, c);
        const top = r === rowStart ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        const left = c === colStart ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        const bottom = r === rowEnd ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        const right = c === colEnd ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        cell.border = { top: top as any, left: left as any, bottom: bottom as any, right: right as any };
      }
    }
  };

  // Header
  sheet.mergeCells('B2:F2');
  const title1 = sheet.getCell('B2');
  title1.value = meta.bankName;
  title1.font = { bold: true, size: 16 };
  title1.alignment = { horizontal: 'left', vertical: 'middle' };

  sheet.mergeCells('B3:F3');
  const title2 = sheet.getCell('B3');
  title2.value = "LAPORAN UJI INTEGRITAS ALOKASI STAGE 2 KOMBINASI (SICR & DEFAULT IMPAIRED)";
  title2.font = { bold: true, size: 12, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: 'left', vertical: 'middle' };

  // Meta
  const metaStyle = { font: { name: "Consolas", size: 11 } };
  
  sheet.getCell('B5').value = "Tanggal Proses";
  sheet.mergeCells('C5:F5');
  sheet.getCell('C5').value = `: ${meta.tanggalProses || "31 Juli 2026"}`;

  sheet.getCell('B6').value = "Tanggal Cetak";
  sheet.mergeCells('C6:F6');
  sheet.getCell('C6').value = `: ${meta.tanggalCetak}`;

  sheet.getCell('B7').value = "Arsitektur Model";
  sheet.mergeCells('C7:F7');
  sheet.getCell('C7').value = `: ${meta.arsitekturModel}`;

  sheet.getCell('B8').value = "Validator Sistem";
  sheet.mergeCells('C8:F8');
  sheet.getCell('C8').value = `: ${meta.validatorSistem}`;

  // Apply styles to meta
  for (let r = 5; r <= 8; r++) {
    sheet.getCell(`B${r}`).font = metaStyle.font;
    sheet.getCell(`C${r}`).font = metaStyle.font;
  }

  // Section A
  sheet.mergeCells('B10:F10');
  sheet.getCell('B10').value = "A. DIAGNOSTIK KECUKUPAN ALOKASI LIFETIME (STAGE 2 & STAGE 3 COMBINED)";
  sheet.getCell('B10').font = { bold: true, color: { argb: "FF0F172A" } };
  sheet.getCell('B10').border = { left: { style: 'thick', color: { argb: "FF00875A" } } };
  
  sheet.mergeCells('B11:C11');
  sheet.getCell('B11').value = "Total Fasilitas Dialokasikan";
  sheet.getCell('B12').value = diagnostik.totalFasilitasDialokasikan.toLocaleString('id-ID');
  sheet.getCell('B12').font = { bold: true, size: 12 };

  sheet.mergeCells('E11:F11');
  sheet.getCell('E11').value = "Status Parameter Pengali";
  sheet.mergeCells('E12:F12');
  sheet.getCell('E12').value = diagnostik.statusParameterPengali;
  sheet.getCell('E12').font = { bold: true, size: 12, color: { argb: "FF059669" } };

  sheet.mergeCells('B14:F14');
  sheet.getCell('B14').value = "a. Kategori SICR_UNDERPERFORMING";
  sheet.getCell('B14').font = { bold: true, color: { argb: "FF475569" } };
  setRowBg(14, "FFF1F5F9");
  
  sheet.getCell('B15').value = "Total Fasilitas";
  sheet.mergeCells('E15:F15');
  sheet.getCell('E15').value = diagnostik.distribusiKualitasKredit.sicrUnderperforming.totalFasilitas.toLocaleString('id-ID') + " Rekening";
  sheet.getCell('E15').font = { bold: true };
  sheet.getCell('E15').alignment = { horizontal: 'right' };
  
  sheet.getCell('B16').value = "Perlakuan Probability of Default";
  sheet.mergeCells('E16:F16');
  sheet.getCell('E16').value = diagnostik.distribusiKualitasKredit.sicrUnderperforming.perlakuanPd;
  sheet.getCell('E16').font = { bold: true };
  sheet.getCell('E16').alignment = { horizontal: 'right' };
  
  sheet.getCell('B17').value = "Rata-rata Assigned PD";
  sheet.mergeCells('E17:F17');
  sheet.getCell('E17').value = diagnostik.distribusiKualitasKredit.sicrUnderperforming.rataRataAssignedPdString;
  sheet.getCell('E17').font = { bold: true, color: { argb: "FF0284C7" } };
  sheet.getCell('E17').alignment = { horizontal: 'right' };

  sheet.mergeCells('B19:F19');
  sheet.getCell('B19').value = "b. Kategori CREDIT IMPAIRED DEFAULT";
  sheet.getCell('B19').font = { bold: true, color: { argb: "FF475569" } };
  setRowBg(19, "FFF1F5F9");

  sheet.getCell('B20').value = "Total Fasilitas";
  sheet.mergeCells('E20:F20');
  sheet.getCell('E20').value = diagnostik.distribusiKualitasKredit.creditImpairedDefault.totalFasilitas.toLocaleString('id-ID') + " Rekening";
  sheet.getCell('E20').font = { bold: true };
  sheet.getCell('E20').alignment = { horizontal: 'right' };
  
  sheet.getCell('B21').value = "Perlakuan Probability of Default";
  sheet.mergeCells('E21:F21');
  sheet.getCell('E21').value = diagnostik.distribusiKualitasKredit.creditImpairedDefault.perlakuanPd;
  sheet.getCell('E21').font = { bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell('E21').alignment = { horizontal: 'right' };
  
  sheet.getCell('B22').value = "Rata-rata Assigned PD";
  sheet.mergeCells('E22:F22');
  sheet.getCell('E22').value = diagnostik.distribusiKualitasKredit.creditImpairedDefault.rataRataAssignedPdString;
  sheet.getCell('E22').font = { bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell('E22').alignment = { horizontal: 'right' };

  sheet.mergeCells('B24:F24');
  sheet.getCell('B24').value = "c. HASIL UJI ASERSI MAKRO";
  sheet.getCell('B24').font = { bold: true, color: { argb: "FF475569" } };
  setRowBg(24, "FFF1F5F9");
  
  sheet.mergeCells('B25:D25');
  sheet.getCell('B25').value = "Fasilitas Macet (Impaired) dengan PD < 100%";
  
  sheet.mergeCells('E25:F25');
  const macetVal = diagnostik.hasilUjiAsersi.fasilitasMacetPdKurang100;
  const statusStr = macetVal === 0 ? "PASSED" : "FAILED";
  const statusColor = macetVal === 0 ? "FF059669" : "FFDC2626";
  
  sheet.getCell('E25').value = {
    richText: [
      { text: `${macetVal} Rekening `, font: { bold: true, color: { argb: "FF000000" } } },
      { text: statusStr, font: { bold: true, color: { argb: statusColor } } }
    ]
  };
  sheet.getCell('E25').alignment = { horizontal: 'right' };

  // Section B
  sheet.mergeCells('B28:F28');
  sheet.getCell('B28').value = "B. SAMPEL AUDIT UJI PETIK (COMBINED LOGIC VOUCHING)";
  sheet.getCell('B28').font = { bold: true, color: { argb: "FF0F172A" } };
  sheet.getCell('B28').border = { left: { style: 'thick', color: { argb: "FF00875A" } } };

  // Sampel 1
  sheet.mergeCells('B30:C30');
  sheet.getCell('B30').value = "SAMPEL 1: FASILITAS SICR (PENURUNAN KUALITAS - BELUM MACET)";
  sheet.getCell('B30').font = { bold: true };
  sheet.getCell('B30').border = { bottom: { style: 'thin', color: { argb: "FFCBD5E1" } } };

  sheet.mergeCells('B31:C31');
  sheet.getCell('B31').value = "No. Rekening";
  sheet.getCell('B31').font = { color: { argb: "FF64748B" } };
  sheet.mergeCells('B32:C32');
  sheet.getCell('B32').value = sampel.sampel1.noRekening;
  sheet.getCell('B32').font = { bold: true };

  sheet.mergeCells('B33:C33');
  sheet.getCell('B33').value = "Hari Tunggakan (DPD)";
  sheet.getCell('B33').font = { color: { argb: "FF64748B" } };
  sheet.mergeCells('B34:C34');
  sheet.getCell('B34').value = sampel.sampel1.hariTunggakan;
  sheet.getCell('B34').font = { bold: true, color: { argb: "FFB45309" } };

  sheet.mergeCells('B35:C35');
  sheet.getCell('B35').value = "Keputusan Sub-Stage";
  sheet.getCell('B35').font = { color: { argb: "FF64748B" } };
  sheet.mergeCells('B36:C36');
  sheet.getCell('B36').value = sampel.sampel1.keputusanSubStage;
  sheet.getCell('B36').font = { bold: true };

  sheet.mergeCells('B37:C37');
  sheet.getCell('B37').value = "Assigned PD Rate";
  sheet.getCell('B37').font = { color: { argb: "FF64748B" } };
  sheet.mergeCells('B38:C38');
  sheet.getCell('B38').value = sampel.sampel1.assignedPdRate;
  sheet.getCell('B38').font = { bold: true, color: { argb: "FF1D4ED8" } };
  
  drawBorder(31, 38, 2, 3);
  setRowBg(31, "FFF8FAFC");
  setRowBg(32, "FFF8FAFC");
  setRowBg(33, "FFF8FAFC");
  setRowBg(34, "FFF8FAFC");
  setRowBg(35, "FFF8FAFC");
  setRowBg(36, "FFF8FAFC");
  setRowBg(37, "FFF8FAFC");
  setRowBg(38, "FFF8FAFC");

  // Sampel 2
  sheet.mergeCells('E30:F30');
  sheet.getCell('E30').value = "SAMPEL 2: FASILITAS IMPAIRED (GAGAL BAYAR / MACET)";
  sheet.getCell('E30').font = { bold: true };
  sheet.getCell('E30').border = { bottom: { style: 'thin', color: { argb: "FFFCA5A5" } } };

  sheet.mergeCells('E31:F31');
  sheet.getCell('E31').value = "No. Rekening";
  sheet.getCell('E31').font = { color: { argb: "FFEF4444" } };
  sheet.mergeCells('E32:F32');
  sheet.getCell('E32').value = sampel.sampel2.noRekening;
  sheet.getCell('E32').font = { bold: true };

  sheet.mergeCells('E33:F33');
  sheet.getCell('E33').value = "Hari Tunggakan (DPD)";
  sheet.getCell('E33').font = { color: { argb: "FFEF4444" } };
  sheet.mergeCells('E34:F34');
  sheet.getCell('E34').value = sampel.sampel2.hariTunggakan;
  sheet.getCell('E34').font = { bold: true, color: { argb: "FFB91C1C" } };

  sheet.mergeCells('E35:F35');
  sheet.getCell('E35').value = "Keputusan Sub-Stage";
  sheet.getCell('E35').font = { color: { argb: "FFEF4444" } };
  sheet.mergeCells('E36:F36');
  sheet.getCell('E36').value = sampel.sampel2.keputusanSubStage;
  sheet.getCell('E36').font = { bold: true, color: { argb: "FF991B1B" } };

  sheet.mergeCells('E37:F37');
  sheet.getCell('E37').value = "Assigned PD Rate";
  sheet.getCell('E37').font = { color: { argb: "FFEF4444" } };
  sheet.mergeCells('E38:F38');
  sheet.getCell('E38').value = sampel.sampel2.assignedPdRate;
  sheet.getCell('E38').font = { bold: true, color: { argb: "FF991B1B" } };

  drawBorder(31, 38, 5, 6);
  setRowBg(31, "FFFEF2F2");
  setRowBg(32, "FFFEF2F2");
  setRowBg(33, "FFFEF2F2");
  setRowBg(34, "FFFEF2F2");
  setRowBg(35, "FFFEF2F2");
  setRowBg(36, "FFFEF2F2");
  setRowBg(37, "FFFEF2F2");
  setRowBg(38, "FFFEF2F2");

  // Catatan
  sheet.mergeCells('B40:F40');
  sheet.getCell('B40').value = "Catatan Eksekutif Auditor Otoritas";
  sheet.getCell('B40').font = { bold: true, size: 9, color: { argb: "FF64748B" } };
  sheet.mergeCells('B41:F42');
  sheet.getCell('B41').value = sampel.catatanEksekutif;
  sheet.getCell('B41').font = { italic: true };
  sheet.getCell('B41').alignment = { vertical: 'top', wrapText: true };
  sheet.getCell('B41').border = {
    top: { style: 'thin', color: { argb: "FFE2E8F0" } },
    left: { style: 'thin', color: { argb: "FFE2E8F0" } },
    bottom: { style: 'thin', color: { argb: "FFE2E8F0" } },
    right: { style: 'thin', color: { argb: "FFE2E8F0" } }
  };
  setRowBg(41, "FFF8FAFC");
  setRowBg(42, "FFF8FAFC");

  const buffer = await workbook.xlsx.writeBuffer();
  
  const formattedCetakDate = meta.rawTanggalCetak || "Unknown";
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="LAPORAN UJI INTEGRITAS ALOKASI STAGE 2 KOMBINASI (SICR & DEFAULT IMPAIRED)_${formattedCetakDate}.xlsx"`,
    },
  });
}
