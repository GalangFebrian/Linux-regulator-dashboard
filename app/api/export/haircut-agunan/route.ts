import { NextResponse } from "next/server";
import { getLaporanHaircutAgunanFromDB } from "@/app/(report)/laporan-parameter-haircut-agunan/services/haircutAgunanDb.service";
import ExcelJS from "exceljs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const snapshotDate = searchParams.get("periode") || new Date().toISOString().split("T")[0];
  const segmen = searchParams.get("segmen") || "ALL";
  const agunan = searchParams.get("agunan") || "ALL";

  const reportData = await getLaporanHaircutAgunanFromDB(snapshotDate, segmen, agunan);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Haircut Agunan");

  const centerAlign: Partial<ExcelJS.Alignment> = { vertical: 'middle', horizontal: 'center' };
  const leftAlign: Partial<ExcelJS.Alignment> = { vertical: 'middle', horizontal: 'left' };
  const rightAlign: Partial<ExcelJS.Alignment> = { vertical: 'middle', horizontal: 'right' };
  
  sheet.columns = [
    { width: 25 },
    { width: 30 },
    { width: 15 },
    { width: 20 },
    { width: 15 },
    { width: 15 },
    { width: 35 },
  ];

  sheet.mergeCells('A1:G1');
  const title1 = sheet.getCell('A1');
  title1.value = reportData.meta.bankName || "PT Bank Muamalat Indonesia Tbk";
  title1.font = { bold: true, size: 12 };
  title1.alignment = centerAlign;

  sheet.mergeCells('A2:G2');
  const title2 = sheet.getCell('A2');
  title2.value = "FIXED REPORT AUDIT : RINGKASAN PARAMETER HAIRCUT AGUNAN";
  title2.font = { bold: true, size: 11 };
  title2.alignment = centerAlign;

  sheet.getCell('A4').value = "Tanggal Cetak Sistem :";
  sheet.getCell('A4').font = { bold: true };
  sheet.getCell('B4').value = snapshotDate;
  sheet.getCell('B4').alignment = leftAlign;

  sheet.mergeCells('E4:G4');
  const statusDoc = sheet.getCell('E4');
  statusDoc.value = "Status Dokumen : Authorized by Risk Committee";
  statusDoc.font = { bold: true };
  statusDoc.alignment = leftAlign;

  const headerRow = sheet.getRow(6);
  headerRow.values = [
    "Segmen Pembiayaan",
    "Tipe Agunan",
    "FSV Disc. (%)",
    "Istishna Penalty (%)",
    "Liq. Cost (%)",
    "Time-to-Sale",
    "Status Otorisasi"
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

  let currentRow = 7;
  reportData.data.forEach((item) => {
    const row = sheet.getRow(currentRow);
    row.getCell(1).value = item.segmen;
    row.getCell(2).value = item.jenisAgunan;
    
    row.getCell(3).value = item.fsvDisc;
    row.getCell(3).numFmt = '0.00';
    row.getCell(3).alignment = rightAlign;
    
    row.getCell(4).value = item.penalty;
    row.getCell(4).numFmt = '0.00';
    row.getCell(4).alignment = rightAlign;
    
    row.getCell(5).value = item.liqCost;
    row.getCell(5).numFmt = '0.00';
    row.getCell(5).alignment = rightAlign;
    
    row.getCell(6).value = item.timeToSale;
    row.getCell(6).alignment = centerAlign;
    
    row.getCell(7).value = item.statusOtorisasi;

    for (let i = 1; i <= 7; i++) {
      row.getCell(i).border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    }
    
    currentRow++;
  });

  currentRow += 1;
  sheet.getCell(`A${currentRow}`).value = "CATATAN AUDIT SISTEM & TATA KELOLA RISIKO:";

  currentRow++;
  sheet.getCell(`A${currentRow}`).value = "1. Validasi Otorisasi: Sistem memblokir dan mengisolasi kalkulasi LGD apabila parameter tidak memiliki nomor pengesahan (Status Otorisasi) yang diterbitkan dan disetujui oleh Komite Risiko.";
  
  currentRow++;
  sheet.getCell(`A${currentRow}`).value = "2. Kepatuhan Syariah (No TVM): Tidak memproyeksikan jadwal pemulihan kas (cash recovery timeline).";
  
  currentRow++;
  sheet.getCell(`A${currentRow}`).value = "3. Aturan Khusus Istishna (Unfinished Asset Penalty): Secara otomatis dieksekusi oleh sistem sebagai penambah beban FSV Discount khusus untuk fasilitas konstruksi yang mengalami default (Stage 2) dengan progres bangunan < 100%.";
  
  currentRow++;
  sheet.getCell(`A${currentRow}`).value = "4. Integritas Data (Immutability): Master data parameter bersifat append-only dan terkunci pada saat proses EOM. Setiap perubahan/kalibrasi haircut untuk bulan berikutnya diwajibkan melalui input record baru dengan RC-ID yang baru.";

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `Fixed_Report_Haircut_${snapshotDate.replace(/-/g, "")}.xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
