import { NextResponse } from "next/server";
import { getLaporanOtomasiTriggerFromDB } from "@/report/services/laporan-otomasi-trigger-inspeksi/otomasiTriggerDb.service";
import ExcelJS from "exceljs";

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

  const reportData = await getLaporanOtomasiTriggerFromDB(periodeStart, periodeEnd);
  const meta = reportData.meta || {};
  const data = reportData.data || [];

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Otomasi Trigger", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },  // A
    { width: 17 }, // B
    { width: 30 }, // C
    { width: 15 }, // D
    { width: 20 }, // E
    { width: 15 }, // F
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
  title2.value = "LAPORAN OTOMASI TRIGGER INSPEKSI FISIK (ASSET CONDITION)";
  title2.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title3 = sheet.getCell(`B${row}`);
  title3.value = "MODUL LGD - SEKTOR RIIL & SYARIAH COMPLIANCE";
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

  sheet.getCell(`B${row}`).value = "Mekanisme Trigger";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.mekanismeTrigger || "Automatic Event-Driven EOD Batch (NPF Kol 3-5)"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row += 4;

  // Section A
  sheet.mergeCells(`B${row}:F${row}`);
  const secA = sheet.getCell(`B${row}`);
  secA.value = "A. RINGKASAN TIKET INSPEKSI LAPANGAN YANG DIBENTUK (NEW DEFAULT TICKETS)";
  secA.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secA.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  sheet.mergeCells(`B${row}:C${row}`);
  sheet.getCell(`B${row}`).value = "Total Rekening Masuk Status NPF Hari Ini";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`D${row}:F${row}`);
  sheet.getCell(`D${row}`).value = `${meta.totalRekeningNpf ?? 0} Rekening`;
  sheet.getCell(`D${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`D${row}`).alignment = { horizontal: "right" };
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(row, c).border = { bottom: { style: "dashed", color: { argb: "FFE2E8F0" } } };
  }
  row++;

  sheet.mergeCells(`B${row}:C${row}`);
  sheet.getCell(`B${row}`).value = "Total Tiket Inspeksi (OTS) Berhasil Dibuat";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`D${row}:F${row}`);
  sheet.getCell(`D${row}`).value = `${meta.totalTiketOts ?? 0} Tiket Terdistribusi`;
  sheet.getCell(`D${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`D${row}`).alignment = { horizontal: "right" };
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(row, c).border = { bottom: { style: "dashed", color: { argb: "FFE2E8F0" } } };
  }
  row++;

  sheet.mergeCells(`B${row}:C${row}`);
  sheet.getCell(`B${row}`).value = "Batas Waktu SLA Pengerjaan Lapangan (7 Hari)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`D${row}:F${row}`);
  sheet.getCell(`D${row}`).value = meta.batasWaktuSla || "-";
  sheet.getCell(`D${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`D${row}`).alignment = { horizontal: "right" };
  row += 3;

  // Section B
  sheet.mergeCells(`B${row}:F${row}`);
  const secB = sheet.getCell(`B${row}`);
  secB.value = "B. STRATIFIKASI BERDASARKAN JENIS AKAD PEMBIAYAAN";
  secB.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secB.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  // Table Headers
  sheet.mergeCells(`B${row}:C${row}`);
  const headerJenis = sheet.getCell(`B${row}`);
  headerJenis.value = "Jenis Akad Pembiayaan";
  
  const headerJumlah = sheet.getCell(`D${row}`);
  headerJumlah.value = "Jumlah Tiket Baru";
  
  const headerStatus = sheet.getCell(`E${row}`);
  headerStatus.value = "Status Penugasan";
  
  const headerSla = sheet.getCell(`F${row}`);
  headerSla.value = "Target SLA";

  [headerJenis, headerJumlah, headerStatus, headerSla].forEach(cell => {
    cell.font = { size: 9, bold: true, color: { argb: "FF334155" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
    cell.border = {
      top: { style: "medium", color: { argb: "FFCBD5E1" } },
      bottom: { style: "medium", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFE2E8F0" } },
      right: { style: "thin", color: { argb: "FFE2E8F0" } },
    };
    if (cell !== headerJenis) cell.alignment = { horizontal: "center" };
  });
  row++;

  // Table Data
  if (data.length > 0) {
    data.forEach(item => {
      sheet.mergeCells(`B${row}:C${row}`);
      const cJenis = sheet.getCell(`B${row}`);
      cJenis.value = item.jenisAkad;
      
      const cJumlah = sheet.getCell(`D${row}`);
      cJumlah.value = item.jumlahTiketBaru;
      
      const cStatus = sheet.getCell(`E${row}`);
      cStatus.value = item.statusPenugasan;
      cStatus.font = { size: 9, bold: true, color: { argb: "FF1E40AF" } }; // Blue color for status
      
      const cSla = sheet.getCell(`F${row}`);
      cSla.value = item.targetSla;

      [cJenis, cJumlah, cStatus, cSla].forEach(cell => {
        cell.font = cell.font || { size: 9, color: { argb: "FF475569" } };
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };
        if (cell !== cJenis) cell.alignment = { horizontal: "center" };
      });
      row++;
    });
  } else {
    sheet.mergeCells(`B${row}:F${row}`);
    const empty = sheet.getCell(`B${row}`);
    empty.value = "Data tidak tersedia";
    empty.alignment = { horizontal: "center" };
    empty.font = { size: 9, italic: true, color: { argb: "FF94A3B8" } };
    empty.border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
    row++;
  }

  // Table Total
  sheet.mergeCells(`B${row}:C${row}`);
  const cTotalLabel = sheet.getCell(`B${row}`);
  cTotalLabel.value = "TOTAL";
  
  const cTotalVal = sheet.getCell(`D${row}`);
  cTotalVal.value = data.reduce((acc, curr) => acc + curr.jumlahTiketBaru, 0) || meta.totalTiketOts || 0;
  
  const cEmpty1 = sheet.getCell(`E${row}`);
  const cEmpty2 = sheet.getCell(`F${row}`);

  [cTotalLabel, cTotalVal, cEmpty1, cEmpty2].forEach(cell => {
    cell.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    cell.border = {
      top: { style: "medium", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
      left: { style: "thin", color: { argb: "FFE2E8F0" } },
      right: { style: "thin", color: { argb: "FFE2E8F0" } },
    };
    if (cell === cTotalVal) cell.alignment = { horizontal: "center" };
  });
  row += 4;

  // Section C: Governance Statement
  sheet.mergeCells(`B${row}:F${row}`);
  const secC = sheet.getCell(`B${row}`);
  secC.value = "C. PERNYATAAN KEPATUHAN TATA KELOLA (GOVERNANCE STATEMENT)";
  secC.font = { size: 9, bold: true, color: { argb: "FF92400E" } };
  row++;

  const govText = `1. Sistem secara otomatis mengunci dan menerbitkan perintah peninjauan fisik tanpa campur tangan manual, menutup risiko "data-hiding" atau penundaan pelaporan pembiayaan bermasalah oleh Cabang.\n2. Setiap tiket mewajibkan petugas lapangan mengunggah kondisi fisik riil untuk dikaitkan dengan penyesuaian nilai pemulihan (Asset Condition Penalty) sesuai prinsip kehati-hatian syariah.`;
  sheet.mergeCells(`B${row}:F${row+2}`);
  const cGov = sheet.getCell(`B${row}`);
  cGov.value = govText;
  cGov.font = { size: 9, color: { argb: "FF78350F" } };
  cGov.alignment = { vertical: "top", wrapText: true };
  cGov.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
  for (let r=row-1; r<=row+2; r++) {
    for (let c=2; c<=6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
      cell.border = {
        top: r === row-1 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined,
        bottom: r === row+2 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined,
      };
    }
  }
  row += 5;

  // Footer
  sheet.mergeCells(`B${row}:F${row}`);
  const f1 = sheet.getCell(`B${row}`);
  f1.value = "Sistem Manajemen Risiko Terintegrasi oleh PT Madani Intelsysdata";
  f1.font = { size: 8, bold: true, color: { argb: "FF64748B" } };
  f1.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const f2 = sheet.getCell(`B${row}`);
  f2.value = `WORM Audit Signature: ${meta.wormSignature || "4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f"}`;
  f2.font = { size: 8, color: { argb: "FF94A3B8" } };
  f2.alignment = { horizontal: "center" };

  const buffer = await workbook.xlsx.writeBuffer();
  // Name the file based on the report title and print date, as requested: [Judul]_[TanggalCetak].xlsx
  const filename = `LAPORAN OTOMASI TRIGGER INSPEKSI FISIK_${printDateParam}.xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
