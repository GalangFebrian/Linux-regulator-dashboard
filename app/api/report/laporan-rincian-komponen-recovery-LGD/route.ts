import { NextResponse } from "next/server";
import { getRincianRecoveryLgdFromDB } from "@/lib/laporan-rincian-komponen-recovery-LGD/services/rincianRecoveryLgdDb.service";
import ExcelJS from "exceljs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || undefined;
  const akad = searchParams.get("akad") || undefined;

  const reportData = await getRincianRecoveryLgdFromDB(akad, search);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Laporan");

  sheet.columns = [
    { width: 18 }, // No. Fasilitas
    { width: 30 }, // Akad
    { width: 18 }, // EAD Macet
    { width: 18 }, // Cash Recovery
    { width: 15 }, // Collateral
    { width: 12 }, // Haircut %
    { width: 15 }, // Direct Cost
    { width: 15 }, // Net Agunan
    { width: 20 }, // Total Net Recovery
  ];

  sheet.getCell('A1').value = reportData.meta.bankName || "PT Bank NTB Syariah";
  sheet.getCell('A1').font = { bold: true, size: 14 };

  sheet.getCell('A2').value = "FIXED REPORT OPERASIONAL: RINCIAN KOMPONEN RECOVERY LGD";
  
  sheet.getCell('A4').value = `Tanggal Data : ${reportData.meta.tanggalPosisiData}`;
  
  const selectedAkadName = akad && akad !== "ALL" 
    ? reportData.meta.filterOptions?.akad?.find((o: any) => o.sandi === akad)?.keterangan || "Semua Akad"
    : "Semua Akad";

  sheet.getCell('A5').value = `Jenis Akad   : ${selectedAkadName}`;

  const headerRow = sheet.getRow(7);
  headerRow.values = [
    "No. Fasilitas",
    "Akad",
    "EAD Macet",
    "Cash Recovery",
    "Collateral",
    "Haircut %",
    "Direct Cost",
    "Net Agunan",
    "Total Net Recovery"
  ];
  headerRow.eachCell((cell) => { cell.font = { bold: true }; });

  let currentRow = 8;
  reportData.data.forEach((item) => {
    const row = sheet.getRow(currentRow);
    row.getCell(1).value = item.noFasilitas;
    row.getCell(2).value = item.akad;

    [3, 4, 5, 7, 8, 9].forEach((colIdx, i) => {
      const keys = ['eadMacet', 'cashRecovery', 'collateral', 'directCost', 'netAgunan', 'totalNetRecovery'];
      row.getCell(colIdx).value = item[keys[i] as keyof typeof item] as number;
      row.getCell(colIdx).numFmt = '#,##0';
    });

    row.getCell(6).value = item.haircut;
    row.getCell(6).numFmt = '0.00%';
    
    currentRow++;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `RINCIAN KOMPONEN RECOVERY LGD (RIIL MUAMALAH).xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
