import { NextRequest, NextResponse } from "next/server";
import { getReportCashRecoveryFromDB } from "@/lib/report-cash-recovery/services/cashRecoveryDb.service";
import { ReportCashRecoveryItem } from "@/lib/report-cash-recovery/types/cashRecovery";
import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "decimal",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
};

interface ColumnConfig {
  header: string;
  width: number;
  kind: "text" | "date" | "currency" | "int";
  numFmt?: string;
  getValue: (row: ReportCashRecoveryItem, rowIndex: number) => string | number;
}

const COLUMNS: ColumnConfig[] = [
  { header: "No", width: 8, kind: "int", numFmt: "0", getValue: (_r, i) => i + 1 },
  { header: "Tanggal Laporan", width: 16, kind: "date", numFmt: "@", getValue: (r) => r.tanggal_laporan ?? "" },
  { header: "Nomor Rekening", width: 22, kind: "text", numFmt: "@", getValue: (r) => r.nomor_rekening ?? "" },
  { header: "CIF", width: 16, kind: "text", numFmt: "@", getValue: (r) => r.cif ?? "" },
  { header: "Jenis Akad", width: 14, kind: "text", numFmt: "@", getValue: (r) => r.jenis_akad ?? "" },
  { header: "Kode Produk Kredit", width: 20, kind: "text", numFmt: "@", getValue: (r) => r.keterangan_product || r.kode_produkkredit || "" },
  { header: "Kode Segment LGD", width: 24, kind: "text", numFmt: "@", getValue: (r) => r.keterangan_segment || r.kode_segment || "" },
  { header: "Kode Valuta", width: 12, kind: "text", getValue: (r) => r.kode_valuta ?? "" },
  { header: "Tanggal Macet", width: 16, kind: "date", numFmt: "@", getValue: (r) => r.tanggal_macet ?? "" },
  { header: "Tanggal Cut Off", width: 16, kind: "date", numFmt: "@", getValue: (r) => r.tanggal_cutoff ?? "" },
  { header: "Tanggal Evaluasi Akhir", width: 20, kind: "date", numFmt: "@", getValue: (r) => r.tanggal_evaluasiakhir ?? "" },
  { header: "Status Default", width: 16, kind: "text", getValue: (r) => r.status_default ?? "" },
  { header: "Start Default Balance", width: 22, kind: "currency", numFmt: "#,##0.00", getValue: (r) => Number(r.start_defaultbalance) || 0 },
  { header: "Evaluation Date Balance", width: 22, kind: "currency", numFmt: "#,##0.00", getValue: (r) => Number(r.evaluation_datebalance) || 0 },
  { header: "Cash Payment Recovery", width: 22, kind: "currency", numFmt: "#,##0.00", getValue: (r) => Number(r.cash_paymentrecovery) || 0 },
  { header: "Parameter 1", width: 18, kind: "text", getValue: (r) => r.parameter_1 ?? "" },
  { header: "Parameter 2", width: 16, kind: "text", numFmt: "@", getValue: (r) => r.parameter_2 ?? "" },
  { header: "Branch Code", width: 14, kind: "text", numFmt: "@", getValue: (r) => r.branch_code ?? "" },
];

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format") || "excel";
  const periode = searchParams.get("periode") || undefined;
  const tanggalLaporan = searchParams.get("tanggalLaporan") || undefined;
  const jenisAkad = searchParams.get("jenisAkad") || undefined;
  const search = searchParams.get("search") || undefined;

  try {
    const reportData = await getReportCashRecoveryFromDB(tanggalLaporan, jenisAkad, search, periode);
    const { data, meta } = reportData;
    const filterOpts = meta.filterOptions || { jenisAkad: [] };

    const getAkadLabel = (val?: string) => {
      if (!val || val === "ALL") return "Semua Akad";
      const codes = val.split(",").map((s) => s.trim()).filter(Boolean);
      return codes
        .map((code) => {
          const found = filterOpts.jenisAkad?.find((o) => String(o.sandi) === code);
          return found ? `${found.sandi} - ${found.keterangan}` : code;
        })
        .join(", ");
    };

    const periodeLabel = meta.periode === "history" ? "History" : "Current";
    const tanggalLabel = tanggalLaporan || meta.tanggalLaporan || "-";
    const jenisAkadLabel = getAkadLabel(jenisAkad);

    if (format === "excel") {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Report Cash Recovery");

      const titleRow = worksheet.addRow(["REPORT CASH RECOVERY"]);
      titleRow.font = { bold: true, size: 16 };
      titleRow.height = 26;
      titleRow.alignment = { vertical: "middle" };

      worksheet.addRow([]);
      worksheet.addRow(["Periode", "", ": " + periodeLabel]);
      worksheet.addRow(["Tanggal Laporan", "", ": " + tanggalLabel]);
      worksheet.addRow(["Jenis Akad", "", ": " + jenisAkadLabel]);
      worksheet.addRow([]);

      worksheet.mergeCells("A1:F1");
      worksheet.mergeCells("A3:B3");
      worksheet.mergeCells("C3:F3");
      worksheet.mergeCells("A4:B4");
      worksheet.mergeCells("C4:F4");
      worksheet.mergeCells("A5:B5");
      worksheet.mergeCells("C5:F5");

      COLUMNS.forEach((col, index) => {
        const sheetCol = worksheet.getColumn(index + 1);
        sheetCol.width = col.width;
        if (col.numFmt) {
          sheetCol.numFmt = col.numFmt;
        }
      });

      const headerRow = worksheet.addRow(COLUMNS.map((c) => c.header));
      headerRow.font = { bold: true };

      data.forEach((row, rowIndex) => {
        const addedRow = worksheet.addRow(
          COLUMNS.map((col) => {
            const val = col.getValue(row, rowIndex);
            if (col.kind === "text" || col.kind === "date") {
              return val != null ? String(val) : "";
            }
            return Number(val) || 0;
          })
        );

        COLUMNS.forEach((col, idx) => {
          const cell = addedRow.getCell(idx + 1);
          if (col.numFmt) {
            cell.numFmt = col.numFmt;
          }
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();

      return new NextResponse(buffer as unknown as BodyInit, {
        headers: {
          "Content-Disposition": 'attachment; filename="Report_CashRecovery.xlsx"',
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      });
    } else if (format === "pdf") {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [560, 210],
      });

      doc.setFontSize(16);
      doc.setFont("helvetica", "bold");
      doc.text("REPORT CASH RECOVERY", 14, 16);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Periode: ${periodeLabel}`, 14, 24);
      doc.text(`Tanggal Laporan: ${tanggalLabel}`, 14, 29);
      doc.text(`Jenis Akad: ${jenisAkadLabel}`, 14, 34);

      const tableData = data.map((row, rowIndex) =>
        COLUMNS.map((col) => {
          const val = col.getValue(row, rowIndex);
          if (col.kind === "currency") {
            return formatCurrency(Number(val) || 0);
          }
          if (col.kind === "text" || col.kind === "date") {
            return val != null ? String(val) : "";
          }
          return val ?? 0;
        })
      );

      autoTable(doc, {
        head: [COLUMNS.map((c) => c.header)],
        body: tableData,
        startY: 40,
        styles: { fontSize: 7, cellPadding: 1.5 },
        headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { top: 40, left: 10, right: 10 },
        theme: "grid",
      });

      const pdfBuffer = doc.output("arraybuffer");

      return new NextResponse(pdfBuffer as ArrayBuffer, {
        headers: {
          "Content-Disposition": 'attachment; filename="REPORT CASH RECOVERY.pdf"',
          "Content-Type": "application/pdf",
        },
      });
    }

    return NextResponse.json({ error: "Invalid format requested" }, { status: 400 });
  } catch (error) {
    console.error("API Export Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
