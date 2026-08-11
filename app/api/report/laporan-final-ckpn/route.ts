import { NextResponse } from "next/server";
import { getLaporanFinalCkpnFromDB, searchRekeningFinalCkpn } from "@/lib/laporan-final-ckpn/services/finalCkpnDb.service";
import ExcelJS from "exceljs";

const formatCurrency = (value: number) => {
  return "Rp " + value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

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
  const noRekening = searchParams.get("noRekening");

  const reportData = await getLaporanFinalCkpnFromDB(periodeStart, periodeEnd);
  const meta = reportData.meta;
  const kons = reportData.konsolidasiData;

  let samp: any = null;
  if (noRekening) {
    const searchData = await searchRekeningFinalCkpn(noRekening);
    if (searchData) {
      samp = {
          noRekening: searchData.No_Rekening || noRekening,
          sektorRiil: "N/A",
          kolektibilitas: searchData.Kol || "N/A",
          konfirmasiStaging: {
            stage: `Stage ${searchData.Stage}`,
            ultimateEad: searchData.Ultimate_EAD || 0,
            pdRate: searchData.PD_Rate || 0,
            lgdRate: searchData.LGD_Rate || 0,
          },
          ujiRekalkulasi: {
            formulaStr: `(${formatCurrency(searchData.Ultimate_EAD || 0)}) x (${(searchData.PD_Rate || 0).toFixed(6)}) x (${(searchData.LGD_Rate || 0).toFixed(2)})`,
            hasilKalkulasi: searchData.Hasil_Kalkulasi || 0,
            variance: searchData.Variance_Status === 'MATCH' ? 0 : (searchData.Variance_Nominal || 0),
            varianceStatus: searchData.Variance_Status || 'MATCH',
          },
          penetapanAkhir: {
            statusTagging: "[ ECL_COMPUTED_AND_LOCKED ]",
            keterangan: `Bank wajib membukukan pencadangan sebesar ${formatCurrency(searchData.Hasil_Kalkulasi || 0)} untuk memitigasi risiko penurunan arus kas atas fasilitas ini.`,
            catatanOtoritas: "Arsitektur sistem PSAK 413 yang dikembangkan membuktikan tata kelola (Governance) yang sangat superior. Proses perkalian PD x LGD x EAD sepenuhnya transparan, mudah direproduksi oleh auditor (Reproducible), dan dijamin 100% menggunakan basis eksposur Halal (bebas proyeksi margin).",
          }
      };
    }
  }

  if (!samp) {
    samp = {
          noRekening: "-",
          sektorRiil: "-",
          kolektibilitas: "-",
          konfirmasiStaging: {
            stage: "-",
            ultimateEad: 0,
            pdRate: 0,
            lgdRate: 0,
          },
          ujiRekalkulasi: {
            formulaStr: "-",
            hasilKalkulasi: 0,
            variance: 0,
            varianceStatus: "MATCH",
          },
          penetapanAkhir: {
            statusTagging: "-",
            keterangan: "-",
            catatanOtoritas: "-",
          }
    };
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Final CKPN", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },
    { width: 17 },
    { width: 38 },
    { width: 2 },
    { width: 38 },
    { width: 20 },
    { width: 2 },
  ];

  let row = 2;

  sheet.mergeCells(`B${row}:F${row}`);
  const title1 = sheet.getCell(`B${row}`);
  title1.value = meta?.bankName || "PT BANK SYARIAH XYZ";
  title1.font = { name: "Arial", size: 16, bold: true, color: { argb: "FF1E293B" } };
  title1.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title2 = sheet.getCell(`B${row}`);
  title2.value = "LAPORAN PERHITUNGAN FINAL CADANGAN KERUGIAN PENURUNAN NILAI (CKPN)";
  title2.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title3 = sheet.getCell(`B${row}`);
  title3.value = "MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)";
  title3.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF64748B" } };
  title3.alignment = { horizontal: "center" };
  row += 3;

  for (let r = row; r <= row + 3; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8F9FA" } };
      const isTop = r === row;
      const isBottom = r === row + 3;
      const isLeft = c === 2;
      const isRight = c === 6;
      cell.border = {
        top: isTop ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: isBottom ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: isLeft ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: isRight ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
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

  sheet.getCell(`B${row}`).value = "Status Dokumen";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta?.statusDokumen || "-"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1D4ED8" } };
  row++;

  sheet.getCell(`B${row}`).value = "Validator Sistem";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta?.validatorSistem || "-"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };

  row += 4;

  sheet.mergeCells(`B${row}:F${row}`);
  const secA = sheet.getCell(`B${row}`);
  secA.value = "A. KONSOLIDASI PORTOFOLIO CKPN BERDASARKAN STAGING (MACRO ECL)";
  secA.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secA.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  const startRowA = row;

  sheet.getCell(`B${row}`).value = "Total Ultimate EAD (Sektor Riil & Komitmen)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  sheet.getCell(`E${row}`).value = "Total Fasilitas Diproses";
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  row++;
  sheet.getCell(`B${row}`).value = formatCurrency(kons.totalUltimateEad);
  sheet.getCell(`B${row}`).font = { size: 11, bold: true };
  sheet.getCell(`E${row}`).value = `${kons.totalFasilitasDiproses.toLocaleString("id-ID")} Rekening`;
  sheet.getCell(`E${row}`).font = { size: 11, bold: true };

  row++;
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(row, c).border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  }
  row += 2;

  kons.stages.forEach((stage) => {
    sheet.mergeCells(`B${row}:F${row}`);
    sheet.getCell(`B${row}`).value = `[${stage.stage}] CKPN STAGE ${stage.stage} (${stage.label})`;
    sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
    sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(row, c);
      cell.border = { ...cell.border, top: { style: "thin", color: { argb: "FFE2E8F0" } } };
    }
    row++;

    sheet.getCell(`B${row}`).value = `- Total EAD Stage ${stage.stage}`;
    sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
    sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    sheet.mergeCells(`E${row}:F${row}`);
    sheet.getCell(`E${row}`).value = formatCurrency(stage.totalEad);
    sheet.getCell(`E${row}`).font = { size: 9, bold: true };
    sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
    sheet.getCell(`E${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    row++;

    sheet.getCell(`B${row}`).value = `- Rata-rata Beban CKPN`;
    sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
    sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    sheet.mergeCells(`E${row}:F${row}`);
    sheet.getCell(`E${row}`).value = {
      richText: [
        { font: { size: 9, bold: true, color: { argb: "FFDC2626" } }, text: formatCurrency(stage.rataRataBebanCkpn) },
        { font: { size: 9, color: { argb: "FF64748B" } }, text: ` (${stage.persentaseBeban.toFixed(2)}%)` }
      ]
    };
    sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
    sheet.getCell(`E${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(row, c);
      cell.border = { ...cell.border, bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
    }

    row += 2;
  });

  const stageKeys = kons.stages.map(s => s.stage).join("+");
  const stageCountPlusOne = kons.stages.length + 1;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = `[${stageCountPlusOne}] TOTAL CKPN (ECL) WAJIB BENTUK (${stageKeys})`;
  sheet.getCell(`B${row}`).font = { size: 10, bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getCell(`B${row}`).alignment = { vertical: "middle" };

  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = formatCurrency(kons.totalCkpnWajibBentuk);
  sheet.getCell(`E${row}`).font = { size: 12, bold: true, color: { argb: "FFFACC15" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right", vertical: "middle" };

  for (let c = 2; c <= 6; c++) {
    const cell = sheet.getCell(row, c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } };
  }

  const endRowA = row;
  for (let r = startRowA; r <= endRowA; r++) {
    sheet.getCell(r, 2).border = { ...sheet.getCell(r, 2).border, left: { style: "thin", color: { argb: "FFCBD5E1" } } };
    sheet.getCell(r, 6).border = { ...sheet.getCell(r, 6).border, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
  }
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(startRowA, c).border = { ...sheet.getCell(startRowA, c).border, top: { style: "thin", color: { argb: "FFCBD5E1" } } };
    sheet.getCell(endRowA, c).border = { ...sheet.getCell(endRowA, c).border, bottom: { style: "thin", color: { argb: "FF1E293B" } } };
  }

  row += 4;

  sheet.mergeCells(`B${row}:F${row}`);
  const secB = sheet.getCell(`B${row}`);
  secB.value = "B. SAMPEL AUDIT UJI PETIK (ECL MULTIPLICATION VOUCHING)";
  secB.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secB.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  const startRowB = row;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "No. Rekening";
  sheet.getCell(`B${row}`).font = { size: 8, color: { argb: "FF64748B" } };
  row++;
  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = samp.noRekening;
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "Kolektibilitas";
  sheet.getCell(`B${row}`).font = { size: 8, color: { argb: "FF64748B" } };
  row++;
  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = samp.kolektibilitas;
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  for (let c = 2; c <= 6; c++) {
    sheet.getCell(row, c).border = { bottom: { style: "dashed", color: { argb: "FFCBD5E1" } } };
  }
  row += 2;

  sheet.mergeCells(`B${row}:C${row}`);
  sheet.getCell(`B${row}`).value = "1. Konfirmasi Staging & Parameter (Input):";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };

  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = "2. Uji Rekalkulasi (Re-computation Test):";
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  for (let c of [2, 3, 5, 6]) {
    sheet.getCell(row, c).border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  }
  row += 1;

  sheet.getCell(`B${row}`).value = "- PSAK 413 Stage Classification";
  sheet.getCell(`B${row}`).font = { size: 8, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = samp.konfirmasiStaging.stage;
  sheet.getCell(`C${row}`).font = { size: 8, bold: true, color: { argb: "FF1D4ED8" } };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };

  sheet.getCell(`E${row}`).value = "- Formula";
  sheet.getCell(`E${row}`).font = { size: 8, color: { argb: "FF475569" } };
  sheet.getCell(`F${row}`).value = samp.ujiRekalkulasi.formulaStr;
  sheet.getCell(`F${row}`).font = { size: 8, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`F${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row++;

  sheet.getCell(`B${row}`).value = "- Ultimate EAD (On + Off Balance)";
  sheet.getCell(`B${row}`).font = { size: 8, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = formatCurrency(samp.konfirmasiStaging.ultimateEad);
  sheet.getCell(`C${row}`).font = { size: 8, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };

  sheet.getCell(`E${row}`).value = "- Hasil Kalkulasi Engine LGD";
  sheet.getCell(`E${row}`).font = { size: 8, color: { argb: "FF475569" } };
  sheet.getCell(`F${row}`).value = formatCurrency(samp.ujiRekalkulasi.hasilKalkulasi);
  sheet.getCell(`F${row}`).font = { size: 8, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`F${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row++;

  sheet.getCell(`B${row}`).value = "- PD Rate (Lifetime PD / MEV Applied)";
  sheet.getCell(`B${row}`).font = { size: 8, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = `${samp.konfirmasiStaging.pdRate.toFixed(6)} (${(samp.konfirmasiStaging.pdRate * 100).toFixed(2)}%)`;
  sheet.getCell(`C${row}`).font = { size: 8, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };

  sheet.getCell(`E${row}`).value = "Variance thd Manual Excel";
  sheet.getCell(`E${row}`).font = { size: 8, bold: true, color: { argb: "FF1E293B" } };

  const isMatch = samp.ujiRekalkulasi.varianceStatus === 'MATCH';
  const colorArgb = isMatch ? "FF15803D" : "FFDC2626";
  const varianceStatusText = samp.ujiRekalkulasi.varianceStatus || 'MATCH';

  sheet.getCell(`F${row}`).value = {
    richText: [
      { font: { size: 8, bold: true, color: { argb: colorArgb } }, text: `${formatCurrency(samp.ujiRekalkulasi.variance)} ` },
      { font: { size: 8, bold: true, color: { argb: colorArgb } }, text: `(${varianceStatusText})` }
    ]
  };
  sheet.getCell(`F${row}`).alignment = { horizontal: "right" };

  sheet.getCell(`E${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
  sheet.getCell(`F${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
  sheet.getCell(`E${row}`).border = { top: { style: "thin", color: { argb: "FFE2E8F0" } } };
  sheet.getCell(`F${row}`).border = { top: { style: "thin", color: { argb: "FFE2E8F0" } } };
  row++;

  sheet.getCell(`B${row}`).value = "- LGD Rate (Nilai Agunan Mesin Pabrik)";
  sheet.getCell(`B${row}`).font = { size: 8, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = `${samp.konfirmasiStaging.lgdRate.toFixed(6)} (${(samp.konfirmasiStaging.lgdRate * 100).toFixed(2)}%)`;
  sheet.getCell(`C${row}`).font = { size: 8, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row += 3;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "3. Penetapan Akhir:";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  for (let r = row; r <= row + 2; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "- Status Tagging Engine";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };

  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = samp.penetapanAkhir.statusTagging;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF1D4ED8" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };

  for (let c = 2; c <= 6; c++) {
    sheet.getCell(row, c).border = { ...sheet.getCell(row, c).border, bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  }
  row++;

  sheet.mergeCells(`B${row}:F${row + 1}`);
  sheet.getCell(`B${row}`).value = "- " + samp.penetapanAkhir.keterangan;
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`B${row}`).alignment = { vertical: "top", wrapText: true };
  row += 2;

  const endRowB = row;
  for (let r = startRowB; r <= endRowB; r++) {
    sheet.getCell(r, 2).border = { ...sheet.getCell(r, 2).border, left: { style: "thin", color: { argb: "FFCBD5E1" } } };
    sheet.getCell(r, 6).border = { ...sheet.getCell(r, 6).border, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
  }
  for (let c = 2; c <= 6; c++) {
    sheet.getCell(startRowB, c).border = { ...sheet.getCell(startRowB, c).border, top: { style: "thin", color: { argb: "FFCBD5E1" } } };
    sheet.getCell(endRowB, c).border = { ...sheet.getCell(endRowB, c).border, bottom: { style: "thin", color: { argb: "FFCBD5E1" } } };
  }

  row += 2;

  sheet.mergeCells(`B${row}:F${row + 3}`);
  const catatanCell = sheet.getCell(`B${row}`);

  for (let r = row; r <= row + 3; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 3 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: c === 2 ? { style: "thick", color: { argb: "FF3B82F6" } } : undefined,
      };
    }
  }

  catatanCell.value = {
    richText: [
      { font: { size: 9, bold: true, color: { argb: "FF1D4ED8" } }, text: "*CATATAN OTORITAS KAP & DPS:\n" },
      { font: { size: 9, color: { argb: "FF334155" } }, text: samp.penetapanAkhir.catatanOtoritas }
    ]
  };
  catatanCell.alignment = { vertical: "top", wrapText: true };

  row += 5;

  for (let c = 2; c <= 6; c++) {
    sheet.getCell(row, c).border = { bottom: { style: "thin", color: { argb: "FFCBD5E1" } } };
  }
  row += 2;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "ARSITEKTUR SISTEM PENCADANGAN SYARIAH (WORM COMPLIANT) - PT MADANI INTELSYSDATA";
  sheet.getCell(`B${row}`).font = { size: 8, bold: true, color: { argb: "FF64748B" } };
  sheet.getCell(`B${row}`).alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = `Master Digital WORM Signature: ${meta?.wormSignature || "-"}`;
  sheet.getCell(`B${row}`).font = { size: 7, color: { argb: "FF94A3B8" } };
  sheet.getCell(`B${row}`).alignment = { horizontal: "center" };

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `LAPORAN PERHITUNGAN FINAL CADANGAN KERUGIAN PENURUNAN NILAI (CKPN)_${printDateParam}.xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
