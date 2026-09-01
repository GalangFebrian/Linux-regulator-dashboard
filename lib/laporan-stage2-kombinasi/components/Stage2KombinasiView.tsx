"use client";

import React, { useState } from "react";
import { ReportStage2KombinasiData } from "@/lib/laporan-stage2-kombinasi/types/stage2Kombinasi";
import { FileSpreadsheet, Calendar, Filter } from "lucide-react";
import { useRouter } from "next/navigation";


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

export default function Stage2KombinasiView({ initialData , initialTheme }: { initialData: ReportStage2KombinasiData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const diagnostik = initialData.diagnostikData;
  const sampelAudit = initialData.sampelAudit;
  const router = useRouter();

  const [periodeStart, setPeriodeStart] = useState(meta.rawPeriodeStart || "");
  const [periodeEnd, setPeriodeEnd] = useState(meta.rawPeriodeEnd || "");
  const [cetakDate, setCetakDate] = useState(meta.rawTanggalCetak || "");
  const [searchRekening, setSearchRekening] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [sampelAuditData, setSampelAuditData] = useState(sampelAudit);

  const handleSearchRekening = async () => {
    if (!searchRekening) return;
    setIsSearching(true);
    try {
      const response = await fetch(`/api/report/laporan-stage2-kombinasi/search?noRekening=${searchRekening}&periodeStart=${periodeStart}&periodeEnd=${periodeEnd}`);
      if (response.ok) {
        const data = await response.json();
        setSampelAuditData(data);
      } else {
        alert("Data tidak ditemukan");
      }
    } catch (error) {
      console.error("Search error:", error);
      alert("Terjadi kesalahan saat mencari data.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      let fetchUrl = `/api/report/laporan-stage2-kombinasi?periodeStart=${periodeStart}&periodeEnd=${periodeEnd}&cetakDate=${cetakDate}`;
      if (searchRekening) {
        fetchUrl += `&noRekening=${searchRekening}`;
      }
      const response = await fetch(fetchUrl);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `LAPORAN UJI INTEGRITAS ALOKASI STAGE 2 KOMBINASI (SICR & DEFAULT IMPAIRED)_${cetakDate}.xlsx`;
      if (disposition && disposition.indexOf("attachment") !== -1) {
        const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
        const matches = filenameRegex.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, "");
        }
      }

      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      alert("Terjadi kesalahan saat mengunduh Excel.");
    } finally {
      setIsExporting(false);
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
              LAPORAN UJI INTEGRITAS ALOKASI STAGE 2 KOMBINASI (SICR & DEFAULT IMPAIRED)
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
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 w-full">
            <div className="flex flex-wrap items-start gap-4 lg:gap-6">

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Posisi Data</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={periodeStart}
                    onChange={(e) => setPeriodeStart(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A]"
                  />
                  <span className="text-xs font-bold text-slate-500">s/d</span>
                  <input
                    type="date"
                    value={periodeEnd}
                    onChange={(e) => setPeriodeEnd(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
                <input
                  type="date"
                  value={cetakDate}
                  onChange={(e) => setCetakDate(e.target.value)}
                  className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Arsitektur Model</span>
                <div className="bg-white border border-slate-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-slate-700 shadow-sm whitespace-nowrap">
                  {meta.arsitekturModel}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validator Sistem</span>
                <div className="bg-white border border-slate-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-green-700 shadow-sm whitespace-nowrap">
                  {meta.validatorSistem}
                </div>
              </div>

            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  if (periodeStart) params.set("periodeStart", periodeStart);
                  if (periodeEnd) params.set("periodeEnd", periodeEnd);
                  if (cetakDate) params.set("cetakDate", cetakDate);
                  window.location.assign(`?${params.toString()}`);
                }}
              className="flex items-center gap-2 text-xs font-bold hover:opacity-90 px-5 py-2.5 rounded transition-colors shadow-sm"
            >
              <Filter className="w-4 h-4" />
              Terapkan Filter
            </button>
            <button style={{ backgroundColor: theme?.color_btn_dwnld || "#059669", color: "#ffffff" }}
              onClick={handleExportExcel}
              disabled={isExporting}
              className={`hover:opacity-90 transition-opacity ${isExporting ? 'bg-slate-400' : ''}  px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-2 w-full md:w-auto`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              {isExporting ? "Mengunduh..." : "Download Excel"}
            </button>
          </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. DIAGNOSTIK KONSOLIDASI STAGE 2 (MACRO LIFETIME AGGREGATION)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-dashed border-slate-300">
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Fasilitas Dialokasikan ke Stage 2</span>
                  <span className="font-bold text-slate-800 text-lg">{diagnostik?.totalFasilitasDialokasikan.toLocaleString('id-ID')} Rekening</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Status Parameter Pengali Probabilitas</span>
                  <span className="font-bold text-blue-700 text-lg">{diagnostik?.statusParameterPengali}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-4 border-b border-slate-200 pb-1">
                  [1] Distribusi Berdasarkan Kualitas Kredit Internal (Sub-Classification):
                </h4>

                <div className="space-y-4">
                  <div className="bg-slate-50 p-4 border border-slate-200 rounded">
                    <h5 className="font-bold text-slate-700 mb-2 border-b border-slate-200 pb-1">a. Kategori SICR_UNDERPERFORMING</h5>
                    <div className="space-y-2 text-slate-600">
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Total Fasilitas</span>
                        <span className="font-bold">{diagnostik?.distribusiKualitasKredit.sicrUnderperforming.totalFasilitas.toLocaleString('id-ID')} Rekening</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Perlakuan Probability of Default</span>
                        <span className="font-bold text-slate-800">{diagnostik?.distribusiKualitasKredit.sicrUnderperforming.perlakuanPd}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Rata-rata Assigned PD</span>
                        <span className="font-bold text-blue-700">{diagnostik?.distribusiKualitasKredit.sicrUnderperforming.rataRataAssignedPdString}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-red-50 p-4 border border-red-200 rounded">
                    <h5 className="font-bold text-red-800 mb-2 border-b border-red-200 pb-1">b. Kategori CREDIT_IMPAIRED_DEFAULT</h5>
                    <div className="space-y-2 text-slate-700">
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Total Fasilitas</span>
                        <span className="font-bold">{diagnostik?.distribusiKualitasKredit.creditImpairedDefault.totalFasilitas.toLocaleString('id-ID')} Rekening</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Perlakuan Probability of Default</span>
                        <span className="font-bold text-red-800">{diagnostik?.distribusiKualitasKredit.creditImpairedDefault.perlakuanPd}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Rata-rata Assigned PD</span>
                        <span className="font-bold text-red-700">{diagnostik?.distribusiKualitasKredit.creditImpairedDefault.rataRataAssignedPdString}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                  [2] Hasil Uji Asersi Kepatuhan (Compliance Test):
                </h4>
                <div className="bg-slate-50 p-3 rounded border border-slate-200">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>- Fasilitas Macet (Impaired) dengan PD &lt; 100%</span>
                    <span className="font-bold text-green-700 flex items-center gap-1">
                      {diagnostik?.hasilUjiAsersi.fasilitasMacetPdKurang100} Rekening <span className="bg-green-100 px-2 py-0.5 rounded border border-green-300 text-xs ml-2">(PASSED)</span>
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (COMBINED LOGIC VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="mb-6 border-b border-slate-200 pb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-sm text-slate-600 mb-2">
                      Cari No. Rekening
                    </label>
                    <div className="flex flex-col md:flex-row gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="Masukkan Nomor Rekening..."
                        value={searchRekening}
                        onChange={(e) => setSearchRekening(e.target.value)}
                        className="border border-slate-300 rounded px-3 py-2 text-sm w-full md:w-80 shadow-sm focus:outline-none focus:border-[#00875A]"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSearchRekening();
                        }}
                      />
                      <button
                        onClick={handleSearchRekening}
                        disabled={isSearching}
                        className="bg-[#059669] text-white hover:bg-[#006e4a]  px-4 py-2 rounded font-bold text-sm transition-colors shadow-sm disabled:bg-slate-400"
                      >
                        {isSearching ? "Mencari..." : "Cari"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Sampel 1 */}
                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b-2 border-slate-300 pb-1 uppercase">Sampel 1: Fasilitas SICR (Penurunan Kualitas - Belum Macet)</h4>
                  <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded border border-slate-200">
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500">No. Rekening</span>
                      <span className="font-bold text-slate-800">{sampelAuditData?.sampel1.noRekening}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-slate-200">
                      <span className="text-xs text-slate-500">Hari Tunggakan (DPD)</span>
                      <span className="font-bold text-amber-700">{sampelAuditData?.sampel1.hariTunggakan}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-slate-200">
                      <span className="text-xs text-slate-500">Keputusan Sub-Stage</span>
                      <span className="font-bold text-slate-800">{sampelAuditData?.sampel1.keputusanSubStage}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-slate-200">
                      <span className="text-xs text-slate-500">Assigned PD Rate</span>
                      <span className="font-bold text-blue-700">{sampelAuditData?.sampel1.assignedPdRate}</span>
                    </div>
                  </div>
                </div>

                {/* Sampel 2 */}
                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b-2 border-red-300 pb-1 uppercase">Sampel 2: Fasilitas Impaired (Gagal Bayar / Macet)</h4>
                  <div className="space-y-2 text-slate-600 bg-red-50 p-3 rounded border border-red-200">
                    <div className="flex flex-col">
                      <span className="text-xs text-red-500">No. Rekening</span>
                      <span className="font-bold text-slate-800">{sampelAuditData?.sampel2.noRekening}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-red-200">
                      <span className="text-xs text-red-500">Hari Tunggakan (DPD)</span>
                      <span className="font-bold text-red-700">{sampelAuditData?.sampel2.hariTunggakan}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-red-200">
                      <span className="text-xs text-red-500">Keputusan Sub-Stage</span>
                      <span className="font-bold text-red-800">{sampelAuditData?.sampel2.keputusanSubStage}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-red-200">
                      <span className="text-xs text-red-500">Assigned PD Rate</span>
                      <span className="font-bold text-red-700">{sampelAuditData?.sampel2.assignedPdRate}</span>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-blue-600">
            <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2">
              *Catatan Eksekutif KAP Big Four:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {sampelAudit?.catatanEksekutif}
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
