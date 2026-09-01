"use client";

import React from "react";
import { ReportUjiMevSyariahData } from "@/lib/laporan-uji-mev-syariah/types/ujiMevSyariah";
import { FileSpreadsheet, Filter } from "lucide-react";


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

export default function UjiMevSyariahView({ initialData , initialTheme }: { initialData: ReportUjiMevSyariahData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const macroAudit = initialData.macroAuditData;
  const sampelList = initialData.sampelAuditList;

  const [startDate, setStartDate] = React.useState(meta.startDate || "2026-07-01");
  const [endDate, setEndDate] = React.useState(meta.endDate || "2026-07-31");
  const [tanggalCetak, setTanggalCetak] = React.useState(meta.tanggalCetak || "2026-08-29");

  React.useEffect(() => {
    if (meta.startDate) setStartDate(meta.startDate);
    if (meta.endDate) setEndDate(meta.endDate);
    if (meta.tanggalCetak) setTanggalCetak(meta.tanggalCetak);

    const params = new URLSearchParams(window.location.search);
    if (params.get("periodeStart")) setStartDate(params.get("periodeStart") as string);
    if (params.get("periodeEnd")) setEndDate(params.get("periodeEnd") as string);
    if (params.get("tanggalCetak")) setTanggalCetak(params.get("tanggalCetak") as string);
  }, [meta.startDate, meta.endDate, meta.tanggalCetak]);

  const handleExportExcel = async () => {
    alert("Export feature would be integrated here.");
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
              LAPORAN UJI MEV & DISCOUNTING SYARIAH (FORWARD-LOOKING TEST)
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
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 w-full mb-4">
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
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={tanggalCetak}
                    onChange={(e) => setTanggalCetak(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A] h-[34px]"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1 hidden lg:flex">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Pengujian</span>
                <div className="bg-white border border-slate-300 rounded px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm flex items-center h-[34px]">
                  {meta.targetPengujian}
                </div>
              </div>
              <div className="flex flex-col gap-1 hidden lg:flex">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validator Sistem</span>
                <div className="bg-white border border-slate-300 rounded px-3 py-1.5 text-xs font-bold text-green-700 shadow-sm flex items-center h-[34px]">
                  {meta.validatorSistem}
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
                  params.set("tanggalCetak", tanggalCetak);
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
          
          <div className="flex flex-col lg:hidden gap-4 mt-4 pt-4 border-t border-slate-200">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Pengujian</span>
              <div className="bg-white border border-slate-300 rounded px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm flex items-center h-[34px]">
                {meta.targetPengujian}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validator Sistem</span>
              <div className="bg-white border border-slate-300 rounded px-3 py-1.5 text-xs font-bold text-green-700 shadow-sm flex items-center h-[34px]">
                {meta.validatorSistem}
              </div>
            </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. AGREGASI PENGUJIAN VARIABEL MAKROEKONOMI (MEV MACRO AUDIT)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="pb-4 border-b border-dashed border-slate-300">
                <span className="text-slate-500">Total Sektor Ekonomi Dievaluasi</span>
                <span className="font-bold text-slate-800 ml-4">{macroAudit?.totalSektorDievaluasi} Sektor Industri</span>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-3">[1] Hasil Pemindaian Kepatuhan Syariah (Sharia Filtering):</h4>
                <div className="space-y-2 bg-slate-50 p-4 border border-slate-200 rounded">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Indikator Sektor Riil Tervalidasi (Halal)</span>
                    <span className="font-bold text-green-700 flex items-center gap-2">
                      {macroAudit?.hasilPemindaian.indikatorHalal} Sektor
                      <span className="bg-green-100 px-1 py-0.5 rounded border border-green-300 text-xs">(PASSED)</span>
                    </span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600 mt-2">
                    <span>- Indikator Berbasis Suku Bunga (Riba)</span>
                    <span className="font-bold text-blue-700 flex items-center gap-2">
                      {macroAudit?.hasilPemindaian.indikatorRiba} Sektor
                      <span className="bg-blue-100 px-1 py-0.5 rounded border border-blue-300 text-xs">(PASSED)</span>
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-3">[2] Ketentuan Syariah Discounting Cash Flow:</h4>
                <div className="space-y-2 bg-slate-50 p-4 border border-slate-200 rounded">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Penggunaan BI Rate / LIBOR untuk LGD</span>
                    <span className="font-bold text-red-700">{macroAudit?.ketentuanDiscounting.penggunaanBiRate}</span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600 mt-2">
                    <span>- Penggunaan Effective Profit Rate (EPR)</span>
                    <span className="font-bold text-green-700">{macroAudit?.ketentuanDiscounting.penggunaanEpr}</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (REAL-SECTOR FORWARD-LOOKING VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-8">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {sampelList?.map((sampel, idx) => (
                  <div key={idx}>
                    <h4 className="font-bold text-slate-800 mb-3 border-b-2 border-slate-300 pb-1 uppercase">Sampel {sampel.sampelId}: {sampel.sektorIndustri}</h4>
                    <div className="space-y-2 text-slate-600 bg-slate-50 p-4 rounded border border-slate-200">
                      <div className="flex flex-col md:flex-row justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs text-slate-500">Portofolio</span>
                        <span className="font-bold text-slate-800 text-right">{sampel.portofolio}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs text-slate-500">Lokasi</span>
                        <span className="font-bold text-slate-800 text-right">{sampel.lokasi}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs text-slate-500">Indikator MEV</span>
                        <span className="font-bold text-blue-700 text-right">{sampel.indikatorMev}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs text-slate-500">Proyeksi 12 Bulan</span>
                        <span className="font-bold text-slate-800 text-right">{sampel.proyeksi12Bulan}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between border-b border-slate-200 pb-1">
                        <span className="text-xs text-slate-500">MEV Scalar PD</span>
                        <span className="font-bold text-amber-700 text-right">{sampel.mevScalarPd}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between pt-1">
                        <span className="text-xs text-slate-500">Status Validasi</span>
                        <span className="font-bold text-green-700 text-right">{sampel.statusValidasi}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-green-600">
            <h3 className="text-xs font-bold text-green-900 uppercase tracking-wider mb-2">
              *Catatan Dewan Pengawas Syariah (DPS) & Auditor:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {initialData.catatanDps}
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
