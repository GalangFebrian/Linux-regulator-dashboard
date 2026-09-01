"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReportBiayaRestorasiUjrahData } from "@/lib/laporan-biaya-restorasi-ujrah/types/biayaRestorasiUjrah";
import { FileSpreadsheet, Filter } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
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

export default function BiayaRestorasiUjrahView({ initialData , initialTheme }: { initialData: ReportBiayaRestorasiUjrahData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const kelayakanData = initialData.kelayakanData || [];
  const sampleAudit = initialData.sampleAudit;

  const router = useRouter();
  const searchParams = useSearchParams();

  const [startDate, setStartDate] = useState(meta.startDate || "");
  const [endDate, setEndDate] = useState(meta.endDate || "");
  const [printDate, setPrintDate] = useState(meta.tanggalCetak || new Date().toISOString().split("T")[0]);

  const handleFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (startDate) params.set("periodeStart", startDate);
    if (endDate) params.set("periodeEnd", endDate);
    router.push(`?${params.toString()}`);
  };

  const handleExportExcel = async () => {
    alert("Export feature would be integrated here.");
  };

  const totalAset = kelayakanData.reduce((acc, curr) => acc + curr.jmlAset, 0);
  const totalMaterial = kelayakanData.reduce((acc, curr) => acc + curr.estimasiMaterial, 0);
  const totalUjrah = kelayakanData.reduce((acc, curr) => acc + curr.estimasiUjrah, 0);
  const totalPotongan = kelayakanData.reduce((acc, curr) => acc + curr.totalPotonganNrv, 0);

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
              LAPORAN KALKULASI BIAYA RESTORASI FISIK & UJRAH PERBAIKAN
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL LGD - KONDISI ASET (SEKTOR RIIL)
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
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A]"
                  />
                  <span className="text-xs font-bold text-slate-500">s/d</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={printDate}
                    onChange={(e) => setPrintDate(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1 hidden md:flex">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validasi Sistem</span>
                <div className="bg-white border border-slate-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-slate-700 shadow-sm whitespace-nowrap">
                  {meta.parameterThreshold}
                </div>
              </div>

            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={handleFilter}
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
              A. MATRIKS KELAYAKAN EKONOMIS & BIAYA RIIL (PORTFOLIO AGGREGATION)
            </h3>
            <div className="overflow-x-auto border border-slate-200 w-full shadow-sm">
              <table className="w-full text-left font-mono text-xs md:text-sm border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b-2 border-slate-300">
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs">Status Kelayakan Perbaikan (Ratio)</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-center">Jml Aset</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-right">Estimasi Material</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-right">Estimasi Ujrah Jasa</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 font-bold uppercase text-xs text-right">Total Potongan thd NRV Agunan</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {kelayakanData.length > 0 ? (
                    kelayakanData.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                        <td className="px-3 py-4 md:px-4 md:py-4 border-r border-slate-200 whitespace-pre-wrap">{item.statusKelayakan}</td>
                        <td className="px-3 py-4 md:px-4 md:py-4 border-r border-slate-200 text-center font-bold">{item.jmlAset}</td>
                        <td className="px-3 py-4 md:px-4 md:py-4 border-r border-slate-200 text-right whitespace-nowrap">{formatCurrency(item.estimasiMaterial)}</td>
                        <td className="px-3 py-4 md:px-4 md:py-4 border-r border-slate-200 text-right whitespace-nowrap">{formatCurrency(item.estimasiUjrah)}</td>
                        <td className="px-3 py-4 md:px-4 md:py-4 text-right whitespace-nowrap">
                          {formatCurrency(item.totalPotonganNrv)}
                          {item.isScrap && <div className="text-[10px] text-slate-500 mt-1">(Dikonversi ke Scrap)</div>}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-4 py-4 text-center text-slate-500 italic">Data tidak tersedia</td>
                    </tr>
                  )}
                  {/* Total Row */}
                  <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                    <td className="px-3 py-3 md:px-4 md:py-3 border-r border-slate-200">TOTAL</td>
                    <td className="px-3 py-3 md:px-4 md:py-3 border-r border-slate-200 text-center">{totalAset}</td>
                    <td className="px-3 py-3 md:px-4 md:py-3 border-r border-slate-200 text-right">{formatCurrency(totalMaterial)}</td>
                    <td className="px-3 py-3 md:px-4 md:py-3 border-r border-slate-200 text-right">{formatCurrency(totalUjrah)}</td>
                    <td className="px-3 py-3 md:px-4 md:py-3 text-right">{formatCurrency(totalPotongan)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
            B. SAMPEL AUDIT (UJI PETIK SISTEM SCRAP FALLBACK)
          </h3>
          <div className="bg-[#FAFAFA] border border-slate-200 p-4 md:p-5 shadow-sm font-mono text-xs md:text-sm text-slate-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-slate-200 pb-1">
                  <span className="col-span-1 text-slate-500">Agunan ID</span>
                  <span className="col-span-2 font-bold text-slate-900">: {sampleAudit?.agunanId}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-slate-200 pb-1">
                  <span className="col-span-1 text-slate-500">Jenis Aset</span>
                  <span className="col-span-2 font-bold text-slate-900">: {sampleAudit?.jenisAset}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-slate-200 pb-1">
                  <span className="col-span-1 text-slate-500">Kondisi Fisik</span>
                  <span className="col-span-2 font-bold text-slate-900">: {sampleAudit?.kondisiFisik}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-slate-200 pb-1">
                  <span className="col-span-1 text-slate-500">Base NRV Agunan</span>
                  <span className="col-span-2 font-bold text-slate-900">: {formatCurrency(sampleAudit?.baseNrvAgunan || 0)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold underline mb-2 text-slate-800">Estimasi Bengkel Rekanan:</h4>
                <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
                  <span className="text-slate-500">- Biaya Material/Sparepart</span>
                  <span className="font-bold text-slate-900">: {formatCurrency(sampleAudit?.estimasiBiayaMaterial || 0)}</span>
                </div>
                <div className="flex justify-between border-b border-dashed border-slate-200 pb-1">
                  <span className="text-slate-500">- Ujrah/Jasa Turun Mesin</span>
                  <span className="font-bold text-slate-900">: {formatCurrency(sampleAudit?.ujrahJasa || 0)}</span>
                </div>
                <div className="flex justify-between border-b border-slate-300 pb-1 mt-1">
                  <span className="font-bold text-slate-700">- Total Estimasi Biaya</span>
                  <span className="font-bold text-slate-900">: {formatCurrency(sampleAudit?.totalEstimasiBiaya || 0)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t-2 border-slate-200">
              <h4 className="font-bold mb-2 text-slate-800">Evaluasi Sistem:</h4>
              <div className="mb-2">Rasio Perbaikan = {formatCurrency(sampleAudit?.totalEstimasiBiaya || 0)} / {formatCurrency(sampleAudit?.baseNrvAgunan || 0)} = <span className="font-bold">{sampleAudit?.rasioPerbaikan}%</span></div>
              <div className="mb-4">Status = <span className="font-bold text-red-600">{sampleAudit?.statusEvaluasi}</span></div>

              <div className="bg-[#FFF9E6] border border-[#FDE047] p-3">
                <h4 className="font-bold text-amber-800 mb-1">Tindakan Eksekusi (Scrap Fallback Active):</h4>
                <p className="text-amber-900 leading-relaxed mb-2">
                  {sampleAudit?.tindakanEksekusi}
                </p>
                <div className="font-bold text-lg text-slate-800 mt-2">
                  Final Deduction = {formatCurrency(sampleAudit?.finalDeduction || 0)}. -&gt; <span className="text-green-700 bg-green-100 px-2 py-0.5 rounded border border-green-300">[ VALID & PRUDENT ]</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
        </div>

        {/* Footer */}
        <div className="pb-8 text-center px-4 md:px-8">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest">
            Powered by PT Madani Intelsysdata
          </p>
          <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
            System Hash / WORM Signature: {meta.wormSignature}
          </p>
        </div>

      </div>
    </div>
  );
}
