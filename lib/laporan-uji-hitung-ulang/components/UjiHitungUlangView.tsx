"use client";

import React from "react";
import { ReportUjiHitungUlangData } from "@/lib/laporan-uji-hitung-ulang/types/ujiHitungUlang";
import { FileSpreadsheet, Filter } from "lucide-react";
import * as XLSX from "xlsx-js-style";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};


export interface DashboardTheme {
  id?: number;
  theme_name?: string;
  is_active?: boolean;
  color_bg_header?: string;
  color_text_primary?: string;
  color_text_muted?: string;
  color_bg_box?: string;
  color_border?: string;
  color_accent?: string;
  updated_at?: string;
  color_btn_dwnld?: string;
  color_btn_fltr_reprt?: string;
}

export default function UjiHitungUlangView({ initialData , initialTheme }: { initialData: ReportUjiHitungUlangData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const ekstraksi = initialData.ekstraksiData;
  const sampelList = initialData.rincianSampelList;

  const [startDate, setStartDate] = React.useState(meta.startDate || "2026-07-01");
  const [endDate, setEndDate] = React.useState(meta.endDate || "2026-07-31");
  const [metodePengujian, setMetodePengujian] = React.useState("100 Random Sampling");

  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 2;
  const totalPages = Math.ceil((sampelList?.length || 0) / itemsPerPage);

  const currentItems = React.useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sampelList?.slice(start, start + itemsPerPage) || [];
  }, [sampelList, currentPage]);

  React.useEffect(() => {
    if (meta.startDate) setStartDate(meta.startDate);
    if (meta.endDate) setEndDate(meta.endDate);

    const params = new URLSearchParams(window.location.search);
    if (params.get("periodeStart")) setStartDate(params.get("periodeStart") as string);
    if (params.get("periodeEnd")) setEndDate(params.get("periodeEnd") as string);
    if (params.get("metode")) setMetodePengujian(params.get("metode") as string);
  }, [meta.startDate, meta.endDate]);

  const handleExportExcel = async () => {
    try {
      const headerData = [
        ["================================================================================"],
        ["                           PT BANK SYARIAH XYZ"],
        ["         LAPORAN UJI HITUNG ULANG & REKALKULASI (RE-COMPUTATION TEST)"],
        ["            MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)"],
        ["================================================================================"],
        [`Tanggal Penarikan Data : ${new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })} (Cut-off: ${endDate})`],
        [`Pengguna Ekstraksi     : ${meta.penggunaEkstraksi}`],
        [`Metode Pengujian       : ${metodePengujian}`],
        [`Toleransi Selisih      : ${meta.toleransiSelisih}`],
        ["--------------------------------------------------------------------------------"],
        [""],
        ["A. RINGKASAN EKSTRAKSI SAMPEL AUDIT"],
        [""],
        [`   Total Sampel Ditarik Secara Acak         : ${ekstraksi?.totalSampelDitarik} Rekening`],
        [`   Total Ultimate EAD dari Sampel Terpilih  : Rp ${ekstraksi?.totalUltimateEad.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
        [""],
        ["   Hasil Uji Integritas Komputasi:"],
        [`   - Total System CKPN (LGD Engine)         : Rp ${ekstraksi?.totalSystemCkpn.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
        [`   - Total Hitung Ulang (EAD x PD x LGD)    : Rp ${ekstraksi?.totalHitungUlang.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
        ["   -----------------------------------------------------------------------------"],
        [`   - SELISIH (VARIANCE) KESELURUHAN         : Rp ${ekstraksi?.selisihKeseluruhan.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${(ekstraksi?.selisihKeseluruhan || 0) <= 1000 ? "MATCH" : "NOT MATCH"})`],
        [""],
        [""],
        ["B. RINCIAN SAMPEL AUDIT UJI PETIK (EXTRACTED VOUCHING)"],
        [""]
      ];

      const tableHeaders = [
        "NO. SAMPEL",
        "NO. REKENING",
        "INFO AGUNAN LGD",
        "PSAK STAGE",
        "ULTIMATE EAD AMOUNT",
        "ASSIGNED PD RATE",
        "ASSIGNED LGD RATE",
        "FORMULA REKALKULASI",
        "RECALCULATED / MANUAL CKPN",
        "SYSTEM RECORDED CKPN",
        "VARIANCE",
        "STATUS"
      ];

      const tableRows = sampelList?.map(sampel => [
        sampel.sampelId,
        sampel.noRekening,
        sampel.infoAgunanLgd,
        sampel.parameterInput.psakStage,
        sampel.parameterInput.ultimateEadAmount,
        sampel.parameterInput.assignedPdRate,
        sampel.parameterInput.assignedLgdRate,
        sampel.ujiRekalkulasi.formula,
        sampel.ujiRekalkulasi.recalculatedCkpn,
        sampel.ujiRekalkulasi.systemRecordedCkpn,
        sampel.ujiRekalkulasi.variance,
        sampel.ujiRekalkulasi.status
      ]) || [];

      const ws = XLSX.utils.aoa_to_sheet([
        ...headerData,
        tableHeaders,
        ...tableRows
      ]);

      for (const cellAddress in ws) {
        if (cellAddress[0] === '!') continue;
        const cell = ws[cellAddress];
        if (!cell || cell.v == null) continue;

        const valStr = String(cell.v).toUpperCase();

        cell.s = { font: { bold: false } };
        const rowNum = parseInt(cellAddress.replace(/[^\d]/g, ''), 10);
        const colLetter = cellAddress.replace(/[^A-Z]/g, '');

        // Make headers and titles bold
        if (rowNum <= 5 || rowNum === 12 || rowNum === 17 || rowNum === 24 || rowNum === 26) {
          cell.s.font.bold = true;
        }

        // Color MATCH / PASSED
        if ((valStr.includes("MATCH") && !valStr.includes("NOT MATCH")) || valStr === "PASSED" || valStr === "[ PASSED ]") {
          cell.s.font.color = { rgb: "00B050" };
          cell.s.font.bold = true;
        } else if (valStr.includes("NOT MATCH") || valStr === "NOT PASSED" || valStr === "[ NOT PASSED ]") {
          cell.s.font.color = { rgb: "FF0000" };
          cell.s.font.bold = true;
        }

        // Color Stages
        if (valStr.includes("STAGE 1")) {
          cell.s.font.color = { rgb: "0070C0" };
        } else if (valStr.includes("STAGE 2")) {
          cell.s.font.color = { rgb: "FF0000" };
        }

        // Color Variance (Selisih) yellow/gold
        if (colLetter === 'K' && rowNum > 26) { // Variance column in Section B table
          cell.s.font.color = { rgb: "D9A300" }; // Dark yellow/gold for readability on white
          cell.s.font.bold = true;
        } else if (rowNum === 21 && colLetter === 'C') { // Variance amount in Section A
          cell.s.font.color = { rgb: "D9A300" };
          cell.s.font.bold = true;
        }

        // Right-align PD, LGD, and Formula
        if ((colLetter === 'F' || colLetter === 'G' || colLetter === 'H') && rowNum >= 26) {
          cell.s.alignment = { horizontal: "left" };
        }
      }

      ws['!cols'] = [
        { wch: 12 }, // A: NO. SAMPEL
        { wch: 19 }, // B: NO. REKENING
        { wch: 20 }, // C: INFO AGUNAN LGD
        { wch: 11 }, // D: PSAK STAGE
        { wch: 22 }, // E: ULTIMATE EAD AMOUNT
        { wch: 17 }, // F: ASSIGNED PD RATE
        { wch: 18 }, // G: ASSIGNED LGD RATE
        { wch: 28 }, // H: FORMULA REKALKULASI
        { wch: 29 }, // I: RECALCULATED / MANUAL CKPN
        { wch: 22 }, // J: SYSTEM RECORDED CKPN
        { wch: 9 }, // K: VARIANCE
        { wch: 9 }  // L: STATUS
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Laporan");

      XLSX.writeFile(wb, "LAPORAN UJI HITUNG ULANG & REKALKULASI (RE-COMPUTATION TEST).xlsx");
    } catch (error) {
      console.error("Export failed", error);
      alert("Failed to export Excel file.");
    }
  };

  return (
    <div className="bg-gray-100 min-h-screen w-full md:p-4">
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-md">
        {/* Header */}
        <div className="pt-8 pb-6 px-4 md:px-8 relative mb-2 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex-1 w-full text-center md:text-left">
            <h1 className="text-xl md:text-2xl lg:text-[28px] font-black text-slate-800 tracking-wider uppercase mb-2 text-center">
              {meta.bankName || "PT BANK SYARIAH XYZ"}
            </h1>
            <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest text-center">
              LAPORAN UJI HITUNG ULANG & REKALKULASI (RE-COMPUTATION TEST)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)
            </h3>
          </div>

          
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>


        <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 rounded p-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full">
            <div className="flex flex-wrap items-end gap-4 lg:gap-6 flex-1">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Posisi Data</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A] h-[34px]"
                  />
                  <span className="text-xs font-bold text-slate-500">s/d</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A] h-[34px]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pengguna Ekstraksi</span>
                <div className="bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm flex items-center h-[34px] rounded">
                  {meta.penggunaEkstraksi}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Metode Pengujian</span>
                <select
                  value={metodePengujian}
                  onChange={(e) => setMetodePengujian(e.target.value)}
                  className="border border-slate-300 rounded bg-white px-3 py-1 text-xs font-bold text-blue-700 shadow-sm focus:outline-none focus:border-[#00875A] h-[34px] w-full min-w-[150px] cursor-pointer"
                >
                  <option value="10 Random Sampling">10 Random Sampling</option>
                  <option value="50 Random Sampling">50 Random Sampling</option>
                  <option value="100 Random Sampling">100 Random Sampling</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Toleransi Selisih</span>
                <div className="bg-white border border-slate-200 px-3 py-1.5 text-xs font-bold text-green-700 shadow-sm flex items-center h-[34px] rounded">
                  {meta.toleransiSelisih}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  params.set("periodeStart", startDate);
                  params.set("periodeEnd", endDate);
                  params.set("metode", metodePengujian);
                  window.location.assign(`?${params.toString()}`);
                }}
              className="flex items-center gap-2 text-xs font-bold hover:opacity-90 px-5 py-2.5 rounded transition-colors shadow-sm"
            >
              <Filter className="w-4 h-4" />
              Terapkan Filter
            </button>
            <button style={{ backgroundColor: theme?.color_btn_dwnld || "#059669", color: "#ffffff" }}
              onClick={handleExportExcel}
              className="hover:opacity-90 transition-opacity hover: px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-2 w-full md:w-auto"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Excel
            </button>
          </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. RINGKASAN EKSTRAKSI SAMPEL AUDIT
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Sampel</span>
                  <span className="font-bold text-slate-800 text-lg">{ekstraksi?.totalSampelDitarik} Rekening</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Ultimate EAD</span>
                  <span className="font-bold text-slate-800 text-lg">{formatCurrency(ekstraksi?.totalUltimateEad || 0)}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-3">Hasil Uji Integritas Komputasi:</h4>
                <div className="space-y-2 bg-slate-50 p-4 border border-slate-200 rounded">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Total System CKPN (LGD Engine)</span>
                    <span className="font-bold">{formatCurrency(ekstraksi?.totalSystemCkpn || 0)}</span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Total Hitung Ulang (EAD x PD x LGD)</span>
                    <span className="font-bold">{formatCurrency(ekstraksi?.totalHitungUlang || 0)}</span>
                  </div>
                  <div className="border-t border-slate-300 my-2"></div>
                  <div className={`flex flex-col md:flex-row justify-between items-center text-slate-800 ${((ekstraksi?.selisihKeseluruhan || 0) <= 1000) ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'} p-2 rounded border`}>
                    <span className="font-bold uppercase">- SELISIH (VARIANCE) KESELURUHAN</span>
                    <span className={`font-black flex items-center gap-2 ${((ekstraksi?.selisihKeseluruhan || 0) <= 1000) ? 'text-green-700' : 'text-red-700'}`}>
                      {formatCurrency(ekstraksi?.selisihKeseluruhan || 0)}
                      <span className={`${((ekstraksi?.selisihKeseluruhan || 0) <= 1000) ? 'bg-green-100 border-green-300' : 'bg-red-100 border-red-300'} px-2 py-0.5 rounded border text-xs font-bold`}>
                        ({(ekstraksi?.selisihKeseluruhan || 0) <= 1000 ? "MATCH" : "NOT MATCH"})
                      </span>
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. RINCIAN SAMPEL AUDIT UJI PETIK (EXTRACTED VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-8">

              {currentItems.map((sampel, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 border-b border-slate-200 p-3 font-bold text-slate-800">
                    SAMPEL #{sampel.sampelId}
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-4 border-b border-dashed border-slate-300">
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-500">No. Rekening</span>
                        <span className="font-bold text-slate-800">{sampel.noRekening}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-500">Info Agunan LGD</span>
                        <span className="font-bold text-slate-800 leading-tight">{sampel.infoAgunanLgd}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      <div>
                        <h5 className="font-bold text-slate-800 mb-2">[1] Parameter Input</h5>
                        <div className="space-y-1 bg-slate-50 p-3 rounded border border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500">- PSAK Stage</span>
                            <span className="font-bold text-blue-700">{sampel.parameterInput.psakStage}</span>
                          </div>
                          {sampel.parameterInput.kategoriSubStage && (
                            <div className="flex flex-col mt-1">
                              <span className="text-xs text-slate-500">- Kategori Sub-Stage</span>
                              <span className="font-bold text-red-700">{sampel.parameterInput.kategoriSubStage}</span>
                            </div>
                          )}
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- Ultimate EAD Amount</span>
                            <span className="font-bold">{formatCurrency(sampel.parameterInput.ultimateEadAmount)}</span>
                          </div>
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- Assigned PD Rate</span>
                            <span className="font-bold">{sampel.parameterInput.assignedPdRate}</span>
                          </div>
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- Assigned LGD Rate</span>
                            <span className="font-bold">{sampel.parameterInput.assignedLgdRate}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h5 className="font-bold text-slate-800 mb-2">[2] Uji Rekalkulasi Mandiri</h5>
                        <div className="space-y-1 bg-slate-50 p-3 rounded border border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500">- Formula</span>
                            <span className="font-bold font-sans text-xs bg-white p-1 border border-slate-200 mt-1 inline-block w-fit rounded">{sampel.ujiRekalkulasi.formula}</span>
                          </div>
                          <div className="flex flex-col mt-2">
                            <span className="text-xs text-slate-500">- Recalculated / Manual CKPN</span>
                            <span className="font-bold">{formatCurrency(sampel.ujiRekalkulasi.recalculatedCkpn)}</span>
                          </div>
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- System Recorded CKPN</span>
                            <span className="font-bold">{formatCurrency(sampel.ujiRekalkulasi.systemRecordedCkpn)}</span>
                          </div>
                          <div className="flex flex-row justify-between items-center mt-3 pt-2 border-t-2 border-slate-200 bg-green-50 p-2 rounded">
                            <span className="font-bold">- Variance</span>
                            <span className="font-bold text-green-700 flex items-center gap-1">
                              {formatCurrency(sampel.ujiRekalkulasi.variance)} <span className="bg-green-100 px-1 py-0.5 rounded border border-green-300 text-xs ml-1">{sampel.ujiRekalkulasi.status}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {totalPages > 1 && (
                <div className="flex justify-between items-center mt-6 pt-4 border-t border-slate-200">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-slate-100 border border-slate-300 rounded text-xs font-bold text-slate-700 disabled:opacity-50 hover:bg-slate-200"
                  >
                    Sebelumnya
                  </button>
                  <span className="text-xs font-bold text-slate-600">
                    Halaman {currentPage} dari {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    className="px-4 py-2 bg-slate-100 border border-slate-300 rounded text-xs font-bold text-slate-700 disabled:opacity-50 hover:bg-slate-200"
                  >
                    Selanjutnya
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-amber-500">
            <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2">
              *Pernyataan Asersi Sistem:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {initialData.pernyataanAsersi}
            </p>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
        </div>

        {/* Footer */}
        <div className="pb-8 text-center px-4 md:px-8">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest mb-1">
            Arsitektur Sistem Pencadangan Syariah (WORM Compliant) - PT Madani Intelsysdata
          </p>
          <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
            Master Digital WORM Signature: {meta.wormSignature}
          </p>
        </div>

      </div>
    </div>
  );
}
