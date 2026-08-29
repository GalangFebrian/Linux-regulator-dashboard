import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getLaporanJurnalCkpnSyariahFromDB } from "@/lib/laporan-rekonsiliasi-delta-ckpn/services/jurnalCkpnSyariahDb.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const periodeStart = searchParams.get("periodeStart") || "31 Des 2023";
  const periodeEnd = searchParams.get("periodeEnd") || "31 Des 2023";
  const valuta = searchParams.get("valuta") || "IDR";
  const akad = searchParams.get("akad") || "ALL";
  const aksi = searchParams.get("aksi") || "ALL";
  const search = searchParams.get("search") || "";

  // Ambil data langsung dari DB
  const data = await getLaporanJurnalCkpnSyariahFromDB(periodeStart, periodeEnd, true, valuta, akad, aksi, search);

  const wb = new ExcelJS.Workbook();
  wb.creator = data.meta.bankName;
  wb.lastModifiedBy = "System PSAK 413";
  wb.created = new Date();

  // ExcelJS Color Definitions based on Python script
  const COLOR_HEADER_BG = "FFE2EFDA"; // #E2EFDA
  const COLOR_SUBHEADER_BG = "FFD9EAD3"; // #D9EAD3
  const COLOR_DELTA_BG = "FFFFF2CC"; // #FFF2CC
  const COLOR_WARNING_BG = "FFF8D7DA"; // #f8d7da
  const COLOR_WARNING_TXT = "FF721C24"; // #721c24

  // ==========================================
  // SHEET 1: Summary_Journal_Voucher
  // ==========================================
  const ws1 = wb.addWorksheet("Summary_Journal_Voucher");
  ws1.views = [{ showGridLines: true }];

  // A1:E1 PT BANK SYARIAH XYZ
  ws1.mergeCells("A1:E1");
  const title1 = ws1.getCell("A1");
  title1.value = data.meta.bankName;
  title1.font = { size: 14, bold: true };
  title1.alignment = { vertical: "middle", horizontal: "center" };

  // A2:E2 LAPORAN INTRUKSI JURNAL CKPN BERBASIS AKAD
  ws1.mergeCells("A2:E2");
  const subtitle1 = ws1.getCell("A2");
  subtitle1.value = "LAPORAN INTRUKSI JURNAL CKPN BERBASIS AKAD (PEMURNIAN SYARIAH) - PSAK 413";
  subtitle1.font = { bold: true };
  subtitle1.alignment = { vertical: "middle", horizontal: "center" };

  // Meta Info
  const m1 = ws1.getCell("A4");
  m1.value = "Tanggal Snapshot :";
  m1.font = { bold: true };
  ws1.getCell("B4").value = data.meta.snapshotDate;

  const m2 = ws1.getCell("D4");
  m2.value = "Mata Uang :";
  m2.font = { bold: true };
  ws1.getCell("E4").value = "IDR";

  // Ringkasan Judul
  ws1.mergeCells("A6:E6");
  const sectionTitle1 = ws1.getCell("A6");
  sectionTitle1.value = "RINGKASAN INTRUKSI JURNAL (JOURNAL VOUCHER SUMMARY)";
  sectionTitle1.font = { italic: true };

  // Table Headers Row 7
  const headerRow1 = ws1.getRow(7);
  headerRow1.values = [
    "Jenis Akad (Dinamis)",
    "Aksi Akuntansi (Dinamis)",
    "Total Delta (Nominal Rp)",
    "COA Debet (Dinamis)",
    "COA Kredit (Dinamis)",
  ];
  headerRow1.height = 20;

  headerRow1.eachCell((cell) => {
    cell.font = { bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_HEADER_BG } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
    };
  });

  // Data Rows Sheet 1
  let currRow1 = 8;
  data.ringkasanJurnal.forEach((item) => {
    if (item.aksiAkuntansi === "No Change") return;

    const row = ws1.getRow(currRow1);
    row.values = [
      item.jenisAkad,
      item.aksiAkuntansi,
      item.totalDelta,
      item.coaDebet,
      item.coaKredit,
    ];

    // Style borders and basic text
    row.eachCell((cell) => {
      cell.border = {
        top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
      };
    });

    row.getCell(1).alignment = { horizontal: "left" };
    row.getCell(2).alignment = { horizontal: "left" };

    // Total Delta format and color
    const deltaCell = row.getCell(3);
    deltaCell.numFmt = "#,##0.00";
    deltaCell.alignment = { horizontal: "right" };

    // COA Mapping Warning if Error
    const coaD = row.getCell(4);
    const coaK = row.getCell(5);
    coaD.font = { bold: true };
    coaK.font = { bold: true };
    coaD.alignment = { horizontal: "center" };
    coaK.alignment = { horizontal: "center" };

    if (item.coaDebet === "ERROR") {
      const errStyle = {
        font: { bold: true, color: { argb: COLOR_WARNING_TXT } },
        fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_WARNING_BG } },
        alignment: { horizontal: "center" }
      };
      Object.assign(coaD, errStyle);
      Object.assign(coaK, errStyle);
    }

    currRow1++;
  });

  // GRAND TOTAL Sheet 1
  const totalRow1 = ws1.getRow(currRow1);
  totalRow1.getCell(1).value = "TOTAL BANK";
  totalRow1.getCell(1).font = { bold: true };
  totalRow1.getCell(1).border = {
    top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
  };

  const gTotalCell = totalRow1.getCell(3);
  gTotalCell.value = data.summaryCards.netDelta;
  gTotalCell.font = { bold: true };
  gTotalCell.numFmt = "#,##0.00";
  gTotalCell.alignment = { horizontal: "right" };
  gTotalCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_DELTA_BG } };
  gTotalCell.border = {
    top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
  };

  currRow1 += 2;
  ws1.mergeCells(`A${currRow1}:E${currRow1}`);
  ws1.getCell(`A${currRow1}`).value = "Catatan: Pemetaan COA menggunakan *string mapping* dinamis berdasarkan Jenis Akad untuk pemurnian syariah.";
  ws1.getCell(`A${currRow1}`).font = { italic: true };

  currRow1 += 2;
  ws1.getCell(`A${currRow1}`).value = "Disetujui oleh (Checker),";
  ws1.getCell(`D${currRow1}`).value = "Dibuat oleh (Maker),";

  currRow1 += 3;
  ws1.getCell(`A${currRow1}`).value = "_________________________";
  ws1.getCell(`D${currRow1}`).value = "_________________________";

  currRow1 += 1;
  ws1.getCell(`A${currRow1}`).value = `[Jabatan ${data.meta.checkerRole}]`;
  ws1.getCell(`D${currRow1}`).value = `[Jabatan ${data.meta.makerRole}]`;

  currRow1 += 1;
  ws1.getCell(`A${currRow1}`).value = "Tanggal:";
  ws1.getCell(`D${currRow1}`).value = "Tanggal:";

  ws1.columns = [
    { width: 25 }, // Jenis Akad
    { width: 20 }, // Aksi Akuntansi
    { width: 18 }, // Total Delta
    { width: 20 }, // COA Debet
    { width: 20 }, // COA Kredit
  ];


  // ==========================================
  // SHEET 2: Detailed_Audit_Trail_COA
  // ==========================================
  const ws2 = wb.addWorksheet("Detailed_Audit_Trail_COA");
  ws2.views = [{ showGridLines: true }];

  ws2.mergeCells("A1:K1");
  const title2 = ws2.getCell("A1");
  title2.value = data.meta.bankName;
  title2.font = { size: 14, bold: true };
  title2.alignment = { vertical: "middle", horizontal: "center" };

  ws2.mergeCells("A2:K2");
  const subtitle2 = ws2.getCell("A2");
  subtitle2.value = "LAPORAN DETAIL AUDIT TRAIL PEMETAAN COA CKPN (PSAK 413)";
  subtitle2.font = { bold: true };
  subtitle2.alignment = { vertical: "middle", horizontal: "center" };

  ws2.mergeCells("A4:K4");
  const sectionTitle2 = ws2.getCell("A4");
  sectionTitle2.value = "DETAIL VALIDASI DELTA & PEMETAAN COA PER FASILITAS (AUDIT TRAIL)";
  sectionTitle2.font = { italic: true };

  const headers_det = [
    "No_Fasilitas", "CIF", "Jenis Akad", "Stage", "EAD Netto (Pur)", "Target ECL (A)", "Saldo CKPN (B)", "Delta (A-B)",
    "Aksi Akunt", "COA Debet (Mapped)", "COA Kredit (Mapped)"
  ];

  let currRow2 = 5;

  const groups: { akad: string; aksi: string; items: typeof data.detailAuditTrail }[] = [];
  data.detailAuditTrail.forEach((item) => {
    const group = groups.find(g => g.akad === item.jenisAkad && g.aksi === item.aksiAkuntansi);
    if (group) {
      group.items.push(item);
    } else {
      groups.push({ akad: item.jenisAkad, aksi: item.aksiAkuntansi, items: [item] });
    }
  });

  groups.forEach((group) => {
    const { akad, aksi, items } = group;


    // 2. Table Headers
    const hRow = ws2.getRow(currRow2);
    hRow.values = headers_det;
    hRow.eachCell((cell) => {
      cell.font = { bold: true };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_HEADER_BG } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = {
        top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
      };
    });
    currRow2++;

    // 3. Table Data
    const facilities = items;

    // Urutkan
    facilities.sort((a, b) => b.delta - a.delta);

    facilities.forEach((item) => {
      const row = ws2.getRow(currRow2);

      const aksiStr = item.aksiAkuntansi;

      row.values = [
        item.noFasilitas,
        item.cif,
        item.jenisAkad,
        item.stage,
        item.eadNetto,
        item.targetEcl,
        item.saldoCkpn,
        item.delta,
        aksiStr,
        item.coaDebet,
        item.coaKredit,
      ];

      row.eachCell((cell) => {
        cell.border = {
          top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
        };
      });

      // Akad Background Highlight
      const akadCell = row.getCell(3);
      akadCell.font = { bold: true };
      akadCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3F4F6" } };

      // Aksi Akunt Format
      const aksiCell = row.getCell(9);
      aksiCell.alignment = { horizontal: "center", vertical: "middle" };

      // Delta Format
      const deltaCell = row.getCell(8);
      deltaCell.numFmt = "#,##0.00";
      deltaCell.alignment = { horizontal: "right" };

      // EAD, Target ECL, Saldo Format
      [5, 6, 7].forEach((colIdx) => {
        const cell = row.getCell(colIdx);
        cell.numFmt = "#,##0.00";
        cell.alignment = { horizontal: "right" };
      });

      // COA Handling (Error or No Change)
      const coaD = row.getCell(10);
      const coaK = row.getCell(11);
      coaD.alignment = { horizontal: "center" };
      coaK.alignment = { horizontal: "center" };

      if (item.coaDebet === "ERROR") {
        const errFormat = {
          font: { bold: true, color: { argb: COLOR_WARNING_TXT } },
          fill: { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_WARNING_BG } },
        };
        Object.assign(coaD, errFormat);
        Object.assign(coaK, errFormat);

        row.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_WARNING_BG } };
        row.getCell(1).font = { bold: true, color: { argb: COLOR_WARNING_TXT } };
        row.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_WARNING_BG } };
        row.getCell(2).font = { bold: true, color: { argb: COLOR_WARNING_TXT } };
      }

      currRow2++;
    });

    // 4. Subtotal Segmen
    const subtotalRow = ws2.getRow(currRow2);
    ws2.mergeCells(currRow2, 1, currRow2, 4);
    const subTitleCell = subtotalRow.getCell(1);
    subTitleCell.value = `SUBTOTAL ${akad}`;
    subTitleCell.font = { bold: true };
    subTitleCell.border = { top: { style: "thin" }, bottom: { style: "thin" } };

    // Set borders and background color for all cells in subtotal row
    for (let i = 1; i <= 11; i++) {
      subtotalRow.getCell(i).border = {
        top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" },
      };
      subtotalRow.getCell(i).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF2CC" } }; // Yellow background
    }

    const sub = data.subtotalsByAkad.find((s) => s.jenisAkad === akad && s.aksiAkuntansi === aksi);

    // EAD Netto Subtotal
    const subEadCell = subtotalRow.getCell(5);
    subEadCell.value = sub?.sumEadNetto || 0;
    subEadCell.font = { bold: true };
    subEadCell.numFmt = "#,##0.00";
    subEadCell.alignment = { horizontal: "right" };

    // Target ECL Subtotal
    const subTargetEclCell = subtotalRow.getCell(6);
    subTargetEclCell.value = sub?.sumTargetEcl || 0;
    subTargetEclCell.font = { bold: true };
    subTargetEclCell.numFmt = "#,##0.00";
    subTargetEclCell.alignment = { horizontal: "right" };

    // Saldo CKPN Subtotal
    const subSaldoCkpnCell = subtotalRow.getCell(7);
    subSaldoCkpnCell.value = sub?.sumSaldoCkpn || 0;
    subSaldoCkpnCell.font = { bold: true };
    subSaldoCkpnCell.numFmt = "#,##0.00";
    subSaldoCkpnCell.alignment = { horizontal: "right" };

    // Delta Subtotal
    const subtotalDeltaCell = subtotalRow.getCell(8);
    subtotalDeltaCell.value = sub?.sumDelta || 0;
    subtotalDeltaCell.font = { bold: true };
    subtotalDeltaCell.numFmt = "#,##0.00";
    subtotalDeltaCell.alignment = { horizontal: "right" };

    // Aksi Akunt Subtotal
    const subAksiCell = subtotalRow.getCell(9);
    subAksiCell.value = aksi;
    subAksiCell.alignment = { horizontal: "center", vertical: "middle" };
    subAksiCell.font = { bold: true };

    currRow2 += 2; // Spasi antar grup
  });

  // Tanda Tangan (Maker-Checker)
  currRow2 += 2;
  ws2.getCell(`A${currRow2}`).value = "Disetujui oleh (Checker),";
  ws2.getCell(`H${currRow2}`).value = "Dibuat oleh (Maker),";

  currRow2 += 3;
  ws2.getCell(`A${currRow2}`).value = "_________________________";
  ws2.getCell(`H${currRow2}`).value = "_________________________";

  currRow2 += 1;
  ws2.getCell(`A${currRow2}`).value = `[Jabatan ${data.meta.checkerRole}]`;
  ws2.getCell(`H${currRow2}`).value = `[Jabatan ${data.meta.makerRole}]`;

  currRow2 += 1;
  ws2.getCell(`A${currRow2}`).value = "Tanggal:";
  ws2.getCell(`H${currRow2}`).value = "Tanggal:";

  ws2.columns = [
    { width: 15 }, // Fasilitas
    { width: 15 }, // CIF
    { width: 15 }, // Akad
    { width: 10 }, // Stage
    { width: 20 }, // EAD Netto
    { width: 18 }, // Target ECL
    { width: 18 }, // Saldo CKPN
    { width: 18 }, // Delta
    { width: 15 }, // Aksi
    { width: 20 }, // COA D
    { width: 20 }, // COA K
  ];

  // Write Buffer
  const buffer = await wb.xlsx.writeBuffer();
  const fileName = `Laporan Rekonsiliasi Delta CKPN & Instruksi Jurnal Berbasis Akad (Syariah Pure).xlsx`;

  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
}
