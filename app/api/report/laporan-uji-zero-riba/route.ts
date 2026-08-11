import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getLaporanUjiZeroRibaFromDB } from "@/lib/laporan-uji-zero-riba/services/ujiZeroRibaDb.service";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";
  const cetakDate = searchParams.get("cetakDate") || "";
  const noRekening = searchParams.get("noRekening") || "";

  const data = await getLaporanUjiZeroRibaFromDB(periodeStart, periodeEnd, cetakDate, noRekening);
  const meta = data.meta || {};
  const agregasi = data.agregasiData;
  const sampel = data.sampelAudit;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Uji Zero Riba", {
    properties: { defaultColWidth: 15 },
    views: [{ showGridLines: false }]
  });

  sheet.columns = [
    { width: 2 },
    { width: 30 },
    { width: 25 },
    { width: 10 },
    { width: 20 },
    { width: 2 },
  ];

  const drawBorder = (rowStart: number, rowEnd: number, colStart: number, colEnd: number) => {
    for (let r = rowStart; r <= rowEnd; r++) {
      for (let c = colStart; c <= colEnd; c++) {
        const cell = sheet.getCell(r, c);
        const top = r === rowStart ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        const left = c === colStart ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        const bottom = r === rowEnd ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        const right = c === colEnd ? { style: "thin", color: { argb: "FF000000" } } : undefined;
        cell.border = { top: top as any, left: left as any, bottom: bottom as any, right: right as any };
      }
    }
  };

  const formatRupiahStr = (value: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 2 }).format(value);
  };

  // Header
  sheet.mergeCells('B2:E2');
  const title1 = sheet.getCell('B2');
  title1.value = meta.bankName;
  title1.font = { bold: true, size: 16 };
  title1.alignment = { horizontal: 'left', vertical: 'middle' };

  sheet.mergeCells('B3:E3');
  const title2 = sheet.getCell('B3');
  title2.value = "LAPORAN UJI VERIFIKASI BASIS BEBAS RIBA (ZERO-RIBA BASELINE VERIFICATION)";
  title2.font = { bold: true, size: 12, color: { argb: "FF475569" } };
  title2.alignment = { horizontal: 'left', vertical: 'middle' };

  sheet.mergeCells('B4:E4');
  const title3 = sheet.getCell('B4');
  title3.value = "MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)";
  title3.font = { bold: true, size: 10, color: { argb: "FF64748B" } };
  title3.alignment = { horizontal: 'left', vertical: 'middle' };

  // Meta
  const metaStyle = { font: { name: "Consolas", size: 11 } };
  
  sheet.getCell('B6').value = "Tanggal Posisi Data";
  sheet.mergeCells('C6:E6');
  sheet.getCell('C6').value = `: ${meta.tanggalProses} s/d ${meta.tanggalProsesEnd}`;

  sheet.getCell('B7').value = "Tanggal Cetak";
  sheet.mergeCells('C7:E7');
  sheet.getCell('C7').value = `: ${meta.tanggalCetak}`;

  sheet.getCell('B8').value = "Target Pengujian";
  sheet.mergeCells('C8:E8');
  sheet.getCell('C8').value = `: ${meta.targetPengujian}`;

  sheet.getCell('B9').value = "Validator Sistem";
  sheet.mergeCells('C9:E9');
  sheet.getCell('C9').value = `: ${meta.validatorSistem}`;

  for (let r = 6; r <= 9; r++) {
    sheet.getCell(`B${r}`).font = metaStyle.font;
    sheet.getCell(`C${r}`).font = metaStyle.font;
  }

  // Section A
  sheet.mergeCells('B11:E11');
  sheet.getCell('B11').value = "A. AGREGASI UJI KEMURNIAN BASIS EKSPOSUR (MACRO SHARIA TRACEABILITY)";
  sheet.getCell('B11').font = { bold: true, color: { argb: "FF0F172A" } };
  sheet.getCell('B11').border = { left: { style: 'thick', color: { argb: "FF00875A" } } };
  
  sheet.getCell('B12').value = "Total Fasilitas Diverifikasi";
  sheet.mergeCells('C12:E12');
  sheet.getCell('C12').value = `${agregasi.totalFasilitasDiverifikasi.toLocaleString('id-ID')} Rekening`;
  sheet.getCell('C12').font = { bold: true };
  sheet.getCell('C12').alignment = { horizontal: 'right' };
  
  sheet.mergeCells('B14:E14');
  sheet.getCell('B14').value = "[1] Angka Masukan Engine LGD/ECL";
  sheet.getCell('B14').font = { bold: true, color: { argb: "FF0F172A" } };

  sheet.getCell('B15').value = "- Total Ultimate EAD Input";
  sheet.mergeCells('C15:E15');
  sheet.getCell('C15').value = formatRupiahStr(agregasi.angkaMasukanEngine.totalUltimateEadInput);
  sheet.getCell('C15').font = { bold: true };
  sheet.getCell('C15').alignment = { horizontal: 'right' };
  
  sheet.mergeCells('B17:E17');
  sheet.getCell('B17').value = "[2] Rekonstruksi Ulang Halal Lineage (Audit Engine)";
  sheet.getCell('B17').font = { bold: true, color: { argb: "FF0F172A" } };

  sheet.getCell('B18').value = "(+) Gross Piutang Kotor CBS";
  sheet.mergeCells('C18:E18');
  sheet.getCell('C18').value = formatRupiahStr(agregasi.rekonstruksiUlang.grossPiutangKotorCbs);
  sheet.getCell('C18').font = { bold: true, color: { argb: "FF1D4ED8" } };
  sheet.getCell('C18').alignment = { horizontal: 'right' };

  sheet.getCell('B19').value = "(-) Unearned Margin (Proyeksi 1)";
  sheet.mergeCells('C19:E19');
  sheet.getCell('C19').value = `${formatRupiahStr(agregasi.rekonstruksiUlang.unearnedMarginRejected)} (Reject)`;
  sheet.getCell('C19').font = { bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell('C19').alignment = { horizontal: 'right' };

  sheet.getCell('B20').value = "(-) Margin Suspense (Proyeksi 2)";
  sheet.mergeCells('C20:E20');
  sheet.getCell('C20').value = `${formatRupiahStr(agregasi.rekonstruksiUlang.marginSuspenseRejected)} (Reject)`;
  sheet.getCell('C20').font = { bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell('C20').alignment = { horizontal: 'right' };

  sheet.getCell('B21').value = "(+) CCF Off-Balance Steril";
  sheet.mergeCells('C21:E21');
  sheet.getCell('C21').value = formatRupiahStr(agregasi.rekonstruksiUlang.ccfOffBalanceSteril);
  sheet.getCell('C21').font = { bold: true, color: { argb: "FF1D4ED8" } };
  sheet.getCell('C21').alignment = { horizontal: 'right' };

  sheet.getCell('B22').value = "- Total Recalculated Halal Baseline";
  sheet.getCell('B22').font = { bold: true };
  sheet.mergeCells('C22:E22');
  sheet.getCell('C22').value = formatRupiahStr(agregasi.rekonstruksiUlang.totalRecalculatedHalalBaseline);
  sheet.getCell('C22').font = { bold: true };
  sheet.getCell('C22').alignment = { horizontal: 'right' };
  sheet.getCell('C22').border = { top: { style: 'thin', color: { argb: "FFCBD5E1" } } };

  sheet.getCell('B24').value = "[3] SELISIH KONTAMINASI RIBA (VARIANCE)";
  sheet.getCell('B24').font = { bold: true, color: { argb: "FF0F172A" } };
  sheet.mergeCells('C24:D24');
  sheet.getCell('C24').value = formatRupiahStr(agregasi.selisihKontaminasiRiba);
  sheet.getCell('C24').font = { bold: true, color: agregasi.statusVariance === "HARAM" ? { argb: "FFB91C1C" } : { argb: "FF15803D" } };
  sheet.getCell('C24').alignment = { horizontal: 'right' };
  sheet.getCell('E24').value = `(${agregasi.statusVariance})`;
  sheet.getCell('E24').font = { bold: true, color: agregasi.statusVariance === "HARAM" ? { argb: "FFB91C1C" } : { argb: "FF15803D" } };
  sheet.getCell('E24').alignment = { horizontal: 'right' };

  // Section B
  sheet.mergeCells('B27:E27');
  sheet.getCell('B27').value = "B. SAMPEL AUDIT UJI PETIK (ZERO-RIBA LINEAGE VOUCHING)";
  sheet.getCell('B27').font = { bold: true, color: { argb: "FF0F172A" } };
  sheet.getCell('B27').border = { left: { style: 'thick', color: { argb: "FF00875A" } } };

  sheet.getCell('B29').value = "No. Rekening";
  sheet.getCell('B29').font = { color: { argb: "FF64748B" } };
  sheet.mergeCells('C29:E29');
  sheet.getCell('C29').value = sampel.noRekening;
  sheet.getCell('C29').font = { bold: true };

  sheet.getCell('B30').value = "Segmen";
  sheet.getCell('B30').font = { color: { argb: "FF64748B" } };
  sheet.mergeCells('C30:E30');
  sheet.getCell('C30').value = sampel.sektorRiil;
  sheet.getCell('C30').font = { bold: true };

  sheet.mergeCells('B32:E32');
  sheet.getCell('B32').value = "1. Nilai Terpakai di Engine CKPN (Input Uji):";
  sheet.getCell('B32').font = { bold: true };
  sheet.getCell('B32').border = { bottom: { style: 'thin', color: { argb: "FFE2E8F0" } } };
  
  sheet.getCell('B33').value = "- Ultimate EAD Amount di Modul CKPN";
  sheet.mergeCells('C33:E33');
  sheet.getCell('C33').value = formatRupiahStr(sampel.nilaiTerpakai.ultimateEadAmount);
  sheet.getCell('C33').font = { bold: true };
  sheet.getCell('C33').alignment = { horizontal: 'right' };

  sheet.mergeCells('B35:E35');
  sheet.getCell('B35').value = "2. Penelusuran Mundur (Trace-Back Lineage):";
  sheet.getCell('B35').font = { bold: true };
  sheet.getCell('B35').border = { bottom: { style: 'thin', color: { argb: "FFE2E8F0" } } };

  sheet.getCell('B36').value = "- Piutang Tercatat di Staging CBS";
  sheet.mergeCells('C36:E36');
  sheet.getCell('C36').value = formatRupiahStr(sampel.penelusuranMundur.piutangTercatatCbs);
  sheet.getCell('C36').font = { bold: true };
  sheet.getCell('C36').alignment = { horizontal: 'right' };

  sheet.getCell('B37').value = "- Nilai Margin Masa Depan (Unearned)";
  sheet.mergeCells('C37:E37');
  sheet.getCell('C37').value = formatRupiahStr(sampel.penelusuranMundur.nilaiMarginMasaDepan);
  sheet.getCell('C37').font = { bold: true, color: { argb: "FFDC2626" } };
  sheet.getCell('C37').alignment = { horizontal: 'right' };

  sheet.getCell('B38').value = "- Pemotongan Matematis Engine Netting";
  sheet.mergeCells('C38:E38');
  sheet.getCell('C38').value = sampel.penelusuranMundur.keteranganPemotongan;
  sheet.getCell('C38').font = { bold: true };
  sheet.getCell('C38').alignment = { horizontal: 'right' };

  sheet.getCell('B39').value = "- Hasil Rekonstruksi Audit Sistem";
  sheet.getCell('B39').font = { bold: true };
  sheet.mergeCells('C39:E39');
  sheet.getCell('C39').value = formatRupiahStr(sampel.penelusuranMundur.hasilRekonstruksiAudit);
  sheet.getCell('C39').font = { bold: true, color: { argb: "FF1D4ED8" } };
  sheet.getCell('C39').alignment = { horizontal: 'right' };

  sheet.mergeCells('B41:E41');
  sheet.getCell('B41').value = "3. Kesimpulan Verifikasi:";
  sheet.getCell('B41').font = { bold: true };
  sheet.getCell('B41').border = { bottom: { style: 'thin', color: { argb: "FFE2E8F0" } } };

  sheet.getCell('B42').value = "- Selisih (Variance)";
  sheet.mergeCells('C42:E42');
  sheet.getCell('C42').value = formatRupiahStr(sampel.kesimpulanVerifikasi.selisihVariance);
  sheet.getCell('C42').font = { bold: true, color: { argb: "FF15803D" } };
  sheet.getCell('C42').alignment = { horizontal: 'right' };

  sheet.getCell('B43').value = "- Status Tagging DPS";
  sheet.mergeCells('C43:E43');
  sheet.getCell('C43').value = sampel.kesimpulanVerifikasi.statusTagging;
  sheet.getCell('C43').font = { bold: true, color: { argb: "FF15803D" } };
  sheet.getCell('C43').alignment = { horizontal: 'right' };

  // Catatan
  sheet.mergeCells('B46:E46');
  sheet.getCell('B46').value = "*Pernyataan Resmi Dewan Pengawas Syariah & KAP:";
  sheet.getCell('B46').font = { bold: true, size: 10, color: { argb: "FF1E3A8A" } };
  sheet.mergeCells('B47:E49');
  sheet.getCell('B47').value = data.pernyataanResmi;
  sheet.getCell('B47').font = { italic: true };
  sheet.getCell('B47').alignment = { vertical: 'top', wrapText: true };
  sheet.getCell('B47').border = {
    top: { style: 'thin', color: { argb: "FFE2E8F0" } },
    left: { style: 'thin', color: { argb: "FFE2E8F0" } },
    bottom: { style: 'thin', color: { argb: "FFE2E8F0" } },
    right: { style: 'thin', color: { argb: "FFE2E8F0" } }
  };

  const buffer = await workbook.xlsx.writeBuffer();
  
  const formattedCetakDate = meta.tanggalCetak || new Date().toISOString().split('T')[0];
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="LAPORAN UJI VERIFIKASI BASIS BEBAS RIBA (ZERO-RIBA BASELINE VERIFICATION)_${formattedCetakDate}.xlsx"`,
    },
  });
}
