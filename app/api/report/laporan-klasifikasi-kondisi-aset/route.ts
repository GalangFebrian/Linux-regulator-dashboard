import { NextResponse } from "next/server";
import { getLaporanKlasifikasiKondisiFromDB } from "@/report/services/laporan-klasifikasi-kondisi-aset/klasifikasiKondisiDb.service";
import ExcelJS from "exceljs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";

  const reportData = await getLaporanKlasifikasiKondisiFromDB(periodeStart, periodeEnd);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Klasifikasi Kondisi");

  const centerAlign: Partial<ExcelJS.Alignment> = { vertical: 'middle', horizontal: 'center' };
  const leftAlign: Partial<ExcelJS.Alignment> = { vertical: 'middle', horizontal: 'left' };
  const rightAlign: Partial<ExcelJS.Alignment> = { vertical: 'middle', horizontal: 'right' };

  sheet.columns = [
    { width: 25 },
    { width: 20 },
    { width: 30 },
    { width: 30 },
    { width: 30 },
  ];

  sheet.mergeCells('A1:E1');
  const title1 = sheet.getCell('A1');
  title1.value = reportData.meta?.bankName || "PT BANK SYARIAH XYZ";
  title1.font = { bold: true, size: 12 };
  title1.alignment = centerAlign;

  sheet.mergeCells('A2:E2');
  const title2 = sheet.getCell('A2');
  title2.value = "LAPORAN KLASIFIKASI KONDISI ASET (CONDITION TAGGING)";
  title2.font = { bold: true, size: 11 };
  title2.alignment = centerAlign;

  sheet.getCell('A4').value = "Tanggal Posisi Data :";
  sheet.getCell('A4').font = { bold: true };
  sheet.getCell('B4').value = reportData.meta?.tanggalPosisiData || "-";
  sheet.getCell('B4').alignment = leftAlign;

  sheet.getCell('A5').value = "Tanggal Cetak :";
  sheet.getCell('A5').font = { bold: true };
  sheet.getCell('B5').value = reportData.meta?.tanggalCetak || "-";
  sheet.getCell('B5').alignment = leftAlign;

  const headerRow = sheet.getRow(7);
  headerRow.values = [
    "Grade Kondisi",
    "Jumlah Aset",
    "Nilai Awal (NRV)",
    "Penurunan Fisik",
    "Adjusted NRV"
  ];

  headerRow.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD5E8D4' }
    };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
    cell.alignment = centerAlign;
  });

  let currentRow = 8;
  if (reportData.data && reportData.data.length > 0) {
    let totalJumlahAset = 0;
    let totalNilaiAwal = 0;
    let totalPenurunanFisik = 0;
    let totalAdjustedNrv = 0;

    reportData.data.forEach((item) => {
      const row = sheet.getRow(currentRow);
      row.getCell(1).value = item.gradeKondisi;
      
      row.getCell(2).value = item.jumlahAset;
      row.getCell(2).alignment = centerAlign;
      
      row.getCell(3).value = item.nilaiAwal;
      row.getCell(3).numFmt = '"Rp"#,##0;[Red]-"Rp"#,##0';
      row.getCell(3).alignment = rightAlign;
      
      row.getCell(4).value = item.penurunanFisik;
      row.getCell(4).numFmt = '"Rp"#,##0;[Red]-"Rp"#,##0';
      row.getCell(4).alignment = rightAlign;

      row.getCell(5).value = item.adjustedNrv;
      row.getCell(5).numFmt = '"Rp"#,##0;[Red]-"Rp"#,##0';
      row.getCell(5).alignment = rightAlign;

      for (let i = 1; i <= 5; i++) {
        row.getCell(i).border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      }
      totalJumlahAset += item.jumlahAset;
      totalNilaiAwal += item.nilaiAwal;
      totalPenurunanFisik += item.penurunanFisik;
      totalAdjustedNrv += item.adjustedNrv;

      currentRow++;
    });

    const totalRow = sheet.getRow(currentRow);
    totalRow.getCell(1).value = "TOTAL";
    totalRow.getCell(1).font = { bold: true };

    totalRow.getCell(2).value = totalJumlahAset;
    totalRow.getCell(2).font = { bold: true };
    totalRow.getCell(2).alignment = centerAlign;

    totalRow.getCell(3).value = totalNilaiAwal;
    totalRow.getCell(3).font = { bold: true };
    totalRow.getCell(3).numFmt = '"Rp"#,##0;[Red]-"Rp"#,##0';
    totalRow.getCell(3).alignment = rightAlign;

    totalRow.getCell(4).value = totalPenurunanFisik;
    totalRow.getCell(4).font = { bold: true };
    totalRow.getCell(4).numFmt = '"Rp"#,##0;[Red]-"Rp"#,##0';
    totalRow.getCell(4).alignment = rightAlign;

    totalRow.getCell(5).value = totalAdjustedNrv;
    totalRow.getCell(5).font = { bold: true, color: { argb: 'FF00875A' } };
    totalRow.getCell(5).numFmt = '"Rp"#,##0;[Red]-"Rp"#,##0';
    totalRow.getCell(5).alignment = rightAlign;

    for (let i = 1; i <= 5; i++) {
      totalRow.getCell(i).border = {
        top: { style: 'double' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    }

  } else {
    sheet.mergeCells(`A${currentRow}:E${currentRow}`);
    const emptyCell = sheet.getCell(`A${currentRow}`);
    emptyCell.value = "Data tidak tersedia";
    emptyCell.alignment = centerAlign;
    emptyCell.font = { italic: true };
    for (let i = 1; i <= 5; i++) {
      sheet.getCell(currentRow, i).border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `Laporan_Klasifikasi_Kondisi_Aset_${periodeStart}_to_${periodeEnd}.xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
