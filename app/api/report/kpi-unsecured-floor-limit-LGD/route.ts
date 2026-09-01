import { NextResponse } from "next/server";
import { getUnsecuredFloorLimitLgdFromDB } from "@/lib/kpi-unsecured-floor-limit-LGD/services/unsecuredFloorLimitLgdDb.service";
import ExcelJS from "exceljs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || undefined;
  const tanggal = searchParams.get("tanggal") || undefined;

  const reportData = await getUnsecuredFloorLimitLgdFromDB(search, tanggal);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Laporan");

  sheet.columns = [
    { width: 15 }, // Segmen
    { width: 20 }, // Total EAD Macet
    { width: 20 }, // Unsecured EAD
    { width: 22 }, // Raw LGD (Unsecured)
    { width: 18 }, // Unsecured Floor
    { width: 22 }, // Final Unsecured LGD
    { width: 18 }, // Status
  ];

  sheet.getCell('A1').value = reportData.meta.bankName || "PT Bank NTB Syariah";
  sheet.getCell('A1').font = { bold: true, size: 14 };

  sheet.getCell('A2').value = "FIXED REPORT KPI: UNSECURED FLOOR LIMIT LGD (PORTFOLIO MACET)";
  
  sheet.getCell('A4').value = `Tanggal Data : ${reportData.meta.tanggalPosisiData}`;

  const headerRow = sheet.getRow(6);
  headerRow.values = [
    "Segmen",
    "Total EAD Macet",
    "Unsecured EAD",
    "Raw LGD (Unsecured)",
    "Unsecured Floor",
    "Final Unsecured LGD",
    "Status"
  ];
  headerRow.eachCell((cell) => { cell.font = { bold: true }; });

  let currentRow = 7;
  reportData.data.forEach((item) => {
    const row = sheet.getRow(currentRow);
    row.getCell(1).value = item.segmen;
    
    row.getCell(2).value = item.totalEadMacet;
    row.getCell(2).numFmt = '#,##0';

    row.getCell(3).value = item.unsecuredEad;
    row.getCell(3).numFmt = '#,##0';

    row.getCell(4).value = item.rawLgd;
    row.getCell(4).numFmt = '0.00%';

    row.getCell(5).value = item.unsecuredFloor;
    row.getCell(5).numFmt = '0.00%';

    row.getCell(6).value = item.finalUnsecuredLgd;
    row.getCell(6).numFmt = '0.00%';

    row.getCell(7).value = item.status;
    
    currentRow++;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `UNSECURED FLOOR LIMIT LGD (PORTFOLIO MACET).xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
