import { NextResponse } from "next/server";
import { getLaporanLgdFloorValidationFromDB } from "@/lib/laporan-lgd-floor-validation/services/lgdFloorValidationDb.service";
import ExcelJS from "exceljs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const periodeStart = searchParams.get("periodeStart") || new Date().toISOString().split("T")[0];
  const periodeEnd = searchParams.get("periodeEnd") || new Date().toISOString().split("T")[0];
  const akad = searchParams.get("akad") || "ALL";
  const searchQuery = searchParams.get("search") || "";
  const statusValidasi = searchParams.get("status") || "ALL";

  // Ambil data langsung dari DB
  const reportData = await getLaporanLgdFloorValidationFromDB(periodeStart, periodeEnd, akad, searchQuery, statusValidasi);

  const reportDateFormatted = `${new Date(periodeStart).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })} s/d ${new Date(periodeEnd).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;

  const COLOR_HEADER_BG = "FFE2EFDA"; // #E2EFDA (Light green)
  const COLOR_WARNING_BG = "FFF8D7DA"; // #f8d7da (Light red)
  const COLOR_WARNING_TXT = "FFFF0101"; // #FF0101 (Red)
  const COLOR_GREEN_TXT = "FF008000"; // green text for PASS

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("LGD Floor Validation");
  worksheet.views = [{ showGridLines: true }];

  // Title
  worksheet.mergeCells("A1:J1");
  const titleCell = worksheet.getCell("A1");
  titleCell.value = (reportData.meta.bankName || "PT BANK SYARIAH XYZ").toUpperCase();
  titleCell.font = { size: 14, bold: true };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };

  worksheet.mergeCells("A2:J2");
  const subTitleCell = worksheet.getCell("A2");
  subTitleCell.value = "REPORT AUDIT: IMPLEMENTASI LGD FLOOR 0% (ANTI-NEGATIVE LGD)";
  subTitleCell.font = { bold: true };
  subTitleCell.alignment = { vertical: "middle", horizontal: "center" };

  // Metadata
  const m1 = worksheet.getCell("A4");
  m1.value = "Periode Laporan :";
  m1.font = { bold: true };
  worksheet.getCell("B4").value = reportDateFormatted;

  const m2 = worksheet.getCell("D4");
  m2.value = "Level :";
  m2.font = { bold: true };
  worksheet.getCell("E4").value = "Fasilitas (FAS)";

  const m3 = worksheet.getCell("G4");
  m3.value = "Otorisasi :";
  m3.font = { bold: true };
  worksheet.getCell("H4").value = "Risk Management Dept.";

  worksheet.mergeCells("A6:J6");
  const objCell = worksheet.getCell("A6");
  objCell.value = "Objektif Audit: Mendeteksi LGD mentah < 0% (over-collateralized) dan memastikan intervensi LGD Final sesuai Floor Parameter.";
  objCell.font = { italic: true };

  // Headers
  const headers = [
    "CIF", "No. Fasilitas", "Akad", "Stage", "EAD Netto (Rp)", "Net Rec. (NRV) (Rp)", "LGD Raw (%)", "Floor Limit (%)", "LGD Final (%)", "Status Validasi"
  ];

  const hRow = worksheet.getRow(8);
  hRow.values = headers;
  hRow.height = 20;

  hRow.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_HEADER_BG } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
    };
  });

  let currRow = 9;

  // Add Data
  for (const item of reportData.data) {
    const row = worksheet.getRow(currRow);
    row.values = [
      item.noCif,
      item.noFasilitas,
      item.akad,
      item.stage || "-",
      item.eadNetto,
      item.nrv,
      (item.lgdRaw || 0) * 100,
      (item.floorLimit || 0) * 100,
      (item.lgdFinal || 0) * 100,
      item.statusValidasi,
    ];

    row.eachCell((cell) => {
      cell.border = {
        top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
      };
    });

    row.getCell(5).numFmt = '#,##0.00';
    row.getCell(6).numFmt = '#,##0.00';
    row.getCell(7).numFmt = '0.00"%"';
    row.getCell(8).numFmt = '0.00"%"';
    row.getCell(9).numFmt = '0.00"%"';

    const rawStatus = item.statusValidasi.replace("[RED FLAG] ", "").trim();
    row.getCell(10).value = rawStatus;

    const statusCell = row.getCell(10);
    statusCell.alignment = { horizontal: "center" };

    if (rawStatus === "FLOORED") {
      statusCell.font = { bold: true, color: { argb: COLOR_WARNING_TXT } }; // Merah
    } else {
      statusCell.font = { bold: true, color: { argb: COLOR_GREEN_TXT } }; // Hijau
    }

    currRow++;
  }

  // Add footer notes
  currRow += 2;
  worksheet.getCell(`A${currRow}`).value = "CATATAN AUDIT KONSERVATISME & RISK MANAGEMENT:";
  worksheet.getCell(`A${currRow}`).font = { bold: true };

  currRow++;
  worksheet.getCell(`A${currRow}`).value = "1. STATUS [RED FLAG] FLOORED: Mengindikasikan bahwa nilai Net Recovery melebihi EAD Netto (LGD Negatif).";

  currRow++;
  worksheet.getCell(`A${currRow}`).value = "2. ANTI-NEGATIVE INTERVENTION: Sesuai prinsip konservatisme PSAK 413, Bank tidak mengakui keuntungan (negative impairment) dari fasilitas default. Oleh karena itu, sistem secara otomatis menaikkan LGD Raw menjadi setara dengan Floor Limit (0.00%).";



  // Columns Width
  worksheet.columns = [
    { width: 15 }, // CIF
    { width: 20 }, // No. Fasilitas
    { width: 25 }, // Akad
    { width: 15 }, // Stage
    { width: 20 }, // EAD Netto
    { width: 20 }, // NRV
    { width: 15 }, // LGD Raw
    { width: 15 }, // Floor Limit
    { width: 15 }, // LGD Final
    { width: 30 }, // Status Validasi
  ];

  // Write to buffer
  const buffer = await workbook.xlsx.writeBuffer();

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const filename = `LGD FLOOR VALIDATION REPORT (ANTI-NEGATIVE LGD).xlsx`;

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
