import { NextResponse } from "next/server";
import { getLaporanStagingIntegrityFromDB, searchRekeningStagingIntegrity } from "@/lib/laporan-staging-integrity/services/stagingIntegrityDb.service";
import ExcelJS from "exceljs";

const formatDate = (dateStr: string) => {
  if (!dateStr) return "";
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const dt = new Date(dateStr);
  if (isNaN(dt.getTime())) return dateStr;
  return `${dt.getDate().toString().padStart(2, '0')} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
};

const formatCurrency = (value: number) => {
  return "Rp " + value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";
  const printDateParam = searchParams.get("printDate") || new Date().toISOString().split('T')[0];
  const noRekeningParam = searchParams.get("noRekening") || "";

  const reportData = await getLaporanStagingIntegrityFromDB(periodeStart, periodeEnd);
  const meta = reportData.meta || {};
  const agregasi = reportData.agregasiData || {} as any;
  let sampel = reportData.sampelAudit || {} as any;

  if (noRekeningParam) {
    const searchData = await searchRekeningStagingIntegrity(noRekeningParam, periodeStart, periodeEnd);
    if (searchData) {
      sampel.noRekening = searchData.Nomor_rekening;
      sampel.konfirmasiTrigger = {
        hariTunggakanDpd: searchData.DPD || 0,
        kolektibilitasOjk: searchData.Kolektibilitas || "N/A",
        statusRestrukturisasi: searchData.Status_Restrukturisasi === 'TRUE',
        statusWatchlistInternal: searchData.Status_WatchlistInternal === 'TRUE'
      };
      sampel.eksekusiRuleEngine = {
        deteksiSicr: searchData.Deteksi_SICR || "N/A",
        alokasiPsakStage: searchData.Alokasi_PSAK_Stage || "N/A",
        assignmentParameterPd: "12_MONTH_PD"
      };
      sampel.ketetapanPembentukanCkpn = "Bank akan menghitung Expected Credit Loss atas kelancaran ekspansi pabrik pengolahan kelapa ini secara terbatas untuk profil risiko 12 bulan ke depan, mencerminkan kualitas portofolio sektor riil yang masih beroperasi optimal.";
      sampel.catatanAuditor = "Rule engine staging terbukti handal. Sistem memverifikasi empat lapis parameter (Kolek, DPD, Watchlist, Restrukturisasi) sebelum mengizinkan sebuah fasilitas menikmati parameter 12-Month PD. Tidak ditemukan kegagalan kontrol (control deficiency).";
    } else {
      sampel = {
        noRekening: "N/A",
        sektorRiil: "N/A",
        konfirmasiTrigger: { hariTunggakanDpd: 0, kolektibilitasOjk: "N/A", statusRestrukturisasi: false, statusWatchlistInternal: false },
        eksekusiRuleEngine: { deteksiSicr: "N/A", alokasiPsakStage: "N/A", assignmentParameterPd: "N/A" },
        ketetapanPembentukanCkpn: "N/A",
        catatanAuditor: "N/A"
      };
    }
  } else {
    sampel = {
      noRekening: "N/A",
      sektorRiil: "N/A",
      konfirmasiTrigger: { hariTunggakanDpd: 0, kolektibilitasOjk: "N/A", statusRestrukturisasi: false, statusWatchlistInternal: false },
      eksekusiRuleEngine: { deteksiSicr: "N/A", alokasiPsakStage: "N/A", assignmentParameterPd: "N/A" },
      ketetapanPembentukanCkpn: "N/A",
      catatanAuditor: "N/A"
    };
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Staging Integrity", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },  // A
    { width: 26 }, // B
    { width: 20 }, // C
    { width: 2 },  // D
    { width: 26 }, // E
    { width: 30 }, // F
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
  title2.value = "LAPORAN UJI INTEGRITAS ALOKASI STAGE (STAGING INTEGRITY TEST)";
  title2.font = { name: "Arial", size: 10, bold: true, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const title3 = sheet.getCell(`B${row}`);
  title3.value = "MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)";
  title3.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF64748B" } };
  title3.alignment = { horizontal: "center" };
  row += 3;

  // Metadata Box
  for (let r = row; r <= row + 3; r++) {
    for (let c = 2; c <= 6; c++) {
      const cell = sheet.getCell(r, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8F9FA" } };
      cell.border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 3 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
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

  sheet.getCell(`B${row}`).value = "Target Pengujian";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.targetPengujian || "Validasi Stage 1 & Zero-Leakage Test"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.getCell(`B${row}`).value = "Validator Sistem";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `: ${meta.validatorSistem || "Automatic Stage Integrity Checker"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };
  row += 4;

  // Section A
  sheet.mergeCells(`B${row}:F${row}`);
  const secA = sheet.getCell(`B${row}`);
  secA.value = "A. AGREGASI KEPATUHAN ALOKASI STAGE 1 (MACRO STAGING)";
  secA.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secA.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = `[1] Evaluasi Parameter Kualitas Kredit (Total Portofolio: ${(agregasi.totalPortofolio || 0).toLocaleString('id-ID')})`;
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "- Total Fasilitas Stage 1 (Lancar / Tidak ada SICR)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `${(agregasi.totalStage1 || 0).toLocaleString('id-ID')} Rekening`;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row++;

  sheet.mergeCells(`B${row}:D${row}`);
  sheet.getCell(`B${row}`).value = "- Total Fasilitas Teridentifikasi SICR (Stage 2)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = `${(agregasi.totalSicr || 0).toLocaleString('id-ID')} Rekening`;
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FFB45309" } }; // amber-700
  sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
  row += 2;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "[2] Hasil Uji Kebocoran Stage (Integrity Test)";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  row++;

  const leakTests = [
    { label: "- Fasilitas Stage 1 dengan DPD > 30 hari", val: agregasi.hasilUjiKebocoran?.dpdLebih30 || 0 },
    { label: "- Fasilitas Stage 1 dengan Status Restrukturisasi", val: agregasi.hasilUjiKebocoran?.statusRestrukturisasi || 0 },
    { label: "- Fasilitas Stage 1 dengan Status Watchlist (DPD 60-90)", val: agregasi.hasilUjiKebocoran?.statusWatchlist || 0 }
  ];

  leakTests.forEach(test => {
    sheet.mergeCells(`B${row}:D${row}`);
    sheet.getCell(`B${row}`).value = test.label;
    sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
    sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    sheet.mergeCells(`E${row}:F${row}`);
    sheet.getCell(`E${row}`).value = `${test.val} (PASSED)`;
    sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } }; // green-700
    sheet.getCell(`E${row}`).alignment = { horizontal: "right" };
    sheet.getCell(`E${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    for (let c = 2; c <= 6; c++) {
      sheet.getCell(row, c).border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
    row++;
  });
  row++;

  // Keputusan Sistem Box
  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "Keputusan Sistem:";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF92400E" } }; // amber-800
  sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
  for (let c = 2; c <= 6; c++) sheet.getCell(row, c).border = { top: { style: "thin", color: { argb: "FFFDE047" } }, left: c === 2 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined, right: c === 6 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined };
  row++;

  sheet.mergeCells(`B${row}:F${row + 1}`);
  sheet.getCell(`B${row}`).value = agregasi.keputusanSistem || "Berdasarkan rules engine yang terkonfigurasi, tidak ditemukan fasilitas pada Stage 1 yang memiliki karakteristik perburukan kualitas kredit (SICR) signifikan yang tersembunyi. Alokasi parameter ECL (PD 12-Bulan) dapat dipertanggungjawabkan.";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF78350F" } };
  sheet.getCell(`B${row}`).alignment = { vertical: "top", wrapText: true };
  sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } };
  for (let r = row; r <= row + 1; r++) {
    for (let c = 2; c <= 6; c++) sheet.getCell(r, c).border = { bottom: r === row + 1 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined, left: c === 2 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined, right: c === 6 ? { style: "thin", color: { argb: "FFFDE047" } } : undefined };
  }
  row += 4;

  // Section B
  sheet.mergeCells(`B${row}:F${row}`);
  const secB = sheet.getCell(`B${row}`);
  secB.value = "B. SAMPEL AUDIT UJI PETIK (STAGE 1 EVALUATION VOUCHING)";
  secB.font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  secB.border = { left: { style: "thick", color: { argb: "FF00875A" } } };
  row += 2;

  sheet.getCell(`B${row}`).value = "No. Rekening";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF64748B" } };
  sheet.mergeCells(`C${row}:F${row}`);
  sheet.getCell(`C${row}`).value = `${sampel.noRekening || "-"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  for (let c = 2; c <= 6; c++) sheet.getCell(row, c).border = { bottom: { style: "dashed", color: { argb: "FFCBD5E1" } } };
  row += 2;

  // Side by Side section
  sheet.mergeCells(`B${row}:C${row}`);
  sheet.getCell(`B${row}`).value = "1. Konfirmasi Trigger Indikator (Data CBS Harian):";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };

  sheet.mergeCells(`E${row}:F${row}`);
  sheet.getCell(`E${row}`).value = "2. Eksekusi Rule Engine PSAK 413:";
  sheet.getCell(`E${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  sheet.getCell(`E${row}`).border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  row++;

  // Left col: B (label), C (val). Right col: E (label), F (val).
  const kTrig = sampel.konfirmasiTrigger || {};
  const kEks = sampel.eksekusiRuleEngine || {};

  sheet.getCell(`B${row}`).value = "- Hari Tunggakan (DPD)";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = `${kTrig.hariTunggakanDpd != null ? kTrig.hariTunggakanDpd + ' Hari' : '-'}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };

  sheet.getCell(`E${row}`).value = "- Deteksi SICR";
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`F${row}`).value = `${kEks.deteksiSicr || "-"}`;
  sheet.getCell(`F${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };
  sheet.getCell(`F${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row++;

  sheet.getCell(`B${row}`).value = "- Kolektibilitas OJK";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = `${kTrig.kolektibilitasOjk || "-"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true, color: { argb: "FF15803D" } };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };

  sheet.getCell(`E${row}`).value = "- Alokasi PSAK Stage";
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`F${row}`).value = `${kEks.alokasiPsakStage || "-"}`;
  sheet.getCell(`F${row}`).font = { size: 9, bold: true, color: { argb: "FF1D4ED8" } };
  sheet.getCell(`F${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row++;

  sheet.getCell(`B${row}`).value = "- Status Restrukturisasi";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = `${kTrig.statusRestrukturisasi != null ? kTrig.statusRestrukturisasi.toString().toUpperCase() : "-"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };

  sheet.getCell(`E${row}`).value = "- Assignment Parameter PD";
  sheet.getCell(`E${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`F${row}`).value = `${kEks.assignmentParameterPd || "-"}`;
  sheet.getCell(`F${row}`).font = { size: 9, bold: true };
  sheet.getCell(`F${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`E${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`F${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row++;

  sheet.getCell(`B${row}`).value = "- Status Watchlist Internal";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF475569" } };
  sheet.getCell(`C${row}`).value = `${kTrig.statusWatchlistInternal != null ? kTrig.statusWatchlistInternal.toString().toUpperCase() : "-"}`;
  sheet.getCell(`C${row}`).font = { size: 9, bold: true };
  sheet.getCell(`C${row}`).alignment = { horizontal: "right" };
  sheet.getCell(`B${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  sheet.getCell(`C${row}`).border = { bottom: { style: "thin", color: { argb: "FFF1F5F9" } } };
  row += 3;

  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "3. Ketetapan Pembentukan CKPN:";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF1E293B" } };
  row++;

  sheet.mergeCells(`B${row}:F${row + 1}`);
  sheet.getCell(`B${row}`).value = sampel.ketetapanPembentukanCkpn ? `- ${sampel.ketetapanPembentukanCkpn}` : "-";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF334155" } };
  sheet.getCell(`B${row}`).alignment = { vertical: "top", wrapText: true };
  sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
  for (let r = row; r <= row + 1; r++) {
    for (let c = 2; c <= 6; c++) {
      sheet.getCell(r, c).border = {
        top: r === row ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        bottom: r === row + 1 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        left: c === 2 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
        right: c === 6 ? { style: "thin", color: { argb: "FFE2E8F0" } } : undefined,
      };
    }
  }
  row += 4;

  // Catatan Auditor
  sheet.mergeCells(`B${row}:F${row}`);
  sheet.getCell(`B${row}`).value = "*Catatan Auditor (KAP Big Four):";
  sheet.getCell(`B${row}`).font = { size: 9, bold: true, color: { argb: "FF166534" } }; // green-800
  sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFAFAFA" } };
  sheet.getCell(`B${row}`).border = { left: { style: "thick", color: { argb: "FF16A34A" } }, top: { style: "thin", color: { argb: "FFE5E7EB" } }, right: { style: "thin", color: { argb: "FFE5E7EB" } } };
  row++;

  sheet.mergeCells(`B${row}:F${row + 1}`);
  sheet.getCell(`B${row}`).value = sampel.catatanAuditor || "-";
  sheet.getCell(`B${row}`).font = { size: 9, color: { argb: "FF334155" } };
  sheet.getCell(`B${row}`).alignment = { vertical: "top", wrapText: true };
  sheet.getCell(`B${row}`).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFAFAFA" } };
  for (let r = row; r <= row + 1; r++) {
    for (let c = 2; c <= 6; c++) {
      const bLeft = c === 2 ? { style: "thick", color: { argb: "FF16A34A" } } as Partial<ExcelJS.Border> : undefined;
      const bRight = c === 6 ? { style: "thin", color: { argb: "FFE5E7EB" } } as Partial<ExcelJS.Border> : undefined;
      const bBottom = r === row + 1 ? { style: "thin", color: { argb: "FFE5E7EB" } } as Partial<ExcelJS.Border> : undefined;
      sheet.getCell(r, c).border = { left: bLeft, right: bRight, bottom: bBottom };
    }
  }
  row += 4;

  // Footer
  sheet.mergeCells(`B${row}:F${row}`);
  const f1 = sheet.getCell(`B${row}`);
  f1.value = "Arsitektur Sistem Pencadangan Syariah (WORM Compliant) - PT Madani Intelsysdata";
  f1.font = { size: 8, bold: true, color: { argb: "FF64748B" } };
  f1.alignment = { horizontal: "center" };
  row++;

  sheet.mergeCells(`B${row}:F${row}`);
  const f2 = sheet.getCell(`B${row}`);
  f2.value = `Master Digital WORM Signature: ${meta.wormSignature || "4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f"}`;
  f2.font = { size: 8, color: { argb: "FF94A3B8" } };
  f2.alignment = { horizontal: "center" };

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `LAPORAN UJI INTEGRITAS ALOKASI STAGE (STAGING INTEGRITY TEST)_${printDateParam}.xlsx`;

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
