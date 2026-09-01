import { NextRequest, NextResponse } from "next/server";
import { getLaporanCkpnFromDB } from "@/lib/laporan-ckpn/services/ckpnDb.service";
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

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format");
  const periodeStart = searchParams.get("periodeStart") || undefined;
  const periodeEnd = searchParams.get("periodeEnd") || undefined;
  const periodeLaporan = searchParams.get("periodeLaporan") || undefined;
  const segment = searchParams.get("segment") || undefined;
  const bucket = searchParams.get("bucket") || undefined;
  const metodeCkpn = searchParams.get("metodeCkpn") || undefined;
  const jenisAkad = searchParams.get("jenisAkad") || undefined;
  const search = searchParams.get("search") || undefined;

  try {
    const reportData = await getLaporanCkpnFromDB(
      periodeStart,
      periodeEnd,
      periodeLaporan,
      segment,
      bucket,
      metodeCkpn,
      jenisAkad,
      search
    );

    const { data, meta } = reportData;
    const filterOpts = meta.filterOptions || { periodeLaporan: [], segment: [], bucket: [], metodeCkpn: [], jenisAkad: [] };

    const getLabel = (options: any[], sandi: string, defaultLabel: string) => {
      if (sandi === "ALL" || !sandi) return defaultLabel;
      const found = options?.find((o: any) => String(o.sandi) === String(sandi));
      return found ? found.keterangan : sandi;
    };

    const periodeLaporanLabel = getLabel(filterOpts.periodeLaporan, periodeLaporan || "ALL", "Semua Periode");
    const segmentLabel = getLabel(filterOpts.segment, segment || "ALL", "Semua Segment");
    const bucketLabel = getLabel(filterOpts.bucket, bucket || "ALL", "Semua Bucket");
    const metodeCkpnLabel = getLabel(filterOpts.metodeCkpn, metodeCkpn || "ALL", "Semua Metode Perhitungan CKPN");
    const jenisAkadLabel = getLabel(filterOpts.jenisAkad, jenisAkad || "ALL", "Semua Akad");
    
    const startDateLabel = periodeStart || meta.startDate || "2025-12-31";
    const bankNameStr = meta.bankName || "PT Bank NTB Syariah";

    const headers = [
      "Nomor Kontrak", "CIF", "Nama Debitur", "Kode Cabang", "Segment",
      "DPD", "Bucket", "Stage", "Jenis Valuta", "Plafond", "Outstanding",
      "Nilai Dlm Mata Uang Asal", "Nilai Agunan", "EIR", "Status",
      "ECL Individual", "CKPN Normal Pokok", "CKPN WORST Pokok", "CKPN BEST Pokok",
      "CKPN Normal Bunga", "CKPN WORST Bunga", "CKPN BEST Bunga", "ECL Final",
      "ECL Original", "ECL FinalSystem", "Approve", "Flag StatusData", "Periode Laporan"
    ];
    
    const dbHeaders = [
      "Nomor_Kontrak", "CIF", "Nama_Debitur", "Kode_Cabang", "Segment",
      "DPD", "Bucket", "Stage", "Jenis_Valuta", "Plafond", "Outstanding",
      "Nilai_DalamMata_UangAsal", "Nilai_Agunan", "EIR", "Status",
      "ECL_Individual", "CKPN_Normal_Pokok", "CKPN_WORST_Pokok", "CKPN_BEST_Pokok",
      "CKPN_Normal_Bunga", "CKPN_WORST_Bunga", "CKPN_BEST_Bunga", "ECL_Final",
      "ECL_Original", "ECL_FinalSystem", "Approve", "Flag_StatusData", "Periode_Laporan"
    ];

    if (format === "excel") {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Report CKPN");

      worksheet.addRow([bankNameStr]).font = { bold: true, size: 14 };
      worksheet.addRow(["REPORT CADANGAN KERUGIAN PENURUNAN NILAI (CKPN)"]).font = { bold: true };
      worksheet.addRow([]);
      worksheet.addRow(["Tanggal Data", ": " + startDateLabel]);
      worksheet.addRow(["Periode Laporan", ": " + periodeLaporanLabel]);
      worksheet.addRow(["Segment", ": " + segmentLabel]);
      worksheet.addRow(["Bucket", ": " + bucketLabel]);
      worksheet.addRow(["Metode Perhitungan CKPN", ": " + metodeCkpnLabel]);
      worksheet.addRow(["Jenis Akad", ": " + jenisAkadLabel]);
      worksheet.addRow([]);

      worksheet.mergeCells('A1:F1');
      worksheet.mergeCells('A2:F2');
      worksheet.mergeCells('B4:F4');
      worksheet.mergeCells('B5:F5');
      worksheet.mergeCells('B6:F6');
      worksheet.mergeCells('B7:F7');
      worksheet.mergeCells('B8:F8');
      worksheet.mergeCells('B9:F9');

      worksheet.getColumn(1).width = 25;

      const headerRow = worksheet.addRow(headers);
      headerRow.font = { bold: true };
      
      data.forEach((row: any) => {
        const rowData = dbHeaders.map(header => row[header] ?? "");
        worksheet.addRow(rowData);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      
      return new NextResponse(buffer as unknown as BodyInit, {
        headers: {
          "Content-Disposition": 'attachment; filename="REPORT CADANGAN KERUGIAN PENURUNAN NILAI (CKPN).xlsx"',
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      });

    } else if (format === "pdf") {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [800, 210] 
      });

      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(bankNameStr, 14, 15);
      
      doc.setFontSize(12);
      doc.text("REPORT CADANGAN KERUGIAN PENURUNAN NILAI (CKPN)", 14, 22);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Tanggal Data: ${startDateLabel}`, 14, 30);
      doc.text(`Periode Laporan: ${periodeLaporanLabel}`, 14, 35);
      doc.text(`Segment: ${segmentLabel}`, 14, 40);
      doc.text(`Bucket: ${bucketLabel}`, 14, 45);
      doc.text(`Metode Perhitungan CKPN: ${metodeCkpnLabel}`, 14, 50);
      doc.text(`Jenis Akad: ${jenisAkadLabel}`, 14, 55);

      const tableData = data.map((row: any) => 
        dbHeaders.map(header => {
          const val = row[header] ?? "";
          if (typeof val === 'number') {
            return formatCurrency(val);
          }
          return val;
        })
      );

      autoTable(doc, {
        head: [headers],
        body: tableData,
        startY: 60,
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { top: 60, left: 14, right: 14 },
        theme: 'grid'
      });

      const pdfBuffer = doc.output('arraybuffer');

      return new NextResponse(pdfBuffer as ArrayBuffer, {
        headers: {
          "Content-Disposition": 'attachment; filename="REPORT CADANGAN KERUGIAN PENURUNAN NILAI (CKPN).pdf"',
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
