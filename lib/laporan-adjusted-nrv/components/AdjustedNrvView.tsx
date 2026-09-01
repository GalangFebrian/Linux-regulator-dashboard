"use client";

import React, { useState } from "react";
import { ReportAdjustedNrvData } from "@/lib/laporan-adjusted-nrv/types/adjustedNrv";
import { FileSpreadsheet, Filter } from "lucide-react";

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

export default function AdjustedNrvView({ initialData , initialTheme }: { initialData: ReportAdjustedNrvData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const agregasi = initialData.agregasiData;
  const sampleAudit = initialData.sampleAudit;

  const [startDate, setStartDate] = useState(meta.startDate || "2025-12-31");
  const [endDate, setEndDate] = useState(meta.endDate || "2025-12-31");
  const [printDate, setPrintDate] = useState(() => {
    const today = new Date();
    const tzOffset = today.getTimezoneOffset() * 60000;
    return (new Date(today.getTime() - tzOffset)).toISOString().split('T')[0];
  });
  const [isExporting, setIsExporting] = useState(false);

  React.useEffect(() => {
    if (meta.startDate) setStartDate(meta.startDate);
    if (meta.endDate) setEndDate(meta.endDate);
  }, [meta.startDate, meta.endDate]);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/report/laporan-adjusted-nrv?periodeStart=${startDate}&periodeEnd=${endDate}&printDate=${printDate}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `Laporan_Adjusted_NRV.xlsx`;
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
      a.remove();
    } catch (error) {
      console.error("Export error:", error);
      alert("Gagal mengunduh Excel.");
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
              LAPORAN FINAL PENYESUAIAN NILAI REALISASI BERSIH (ADJUSTED NRV)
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
                <div className="bg-green-100 border border-green-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-green-700 shadow-sm whitespace-nowrap">
                  {meta.validasiSistem}
                </div>
              </div>

            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={() => {
                  const params = new URLSearchParams();
                  params.set("periodeStart", startDate);
                  params.set("periodeEnd", endDate);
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
              {isExporting ? "Downloading..." : "Download Excel"}
            </button>
          </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. AGREGASI EROSI NILAI PORTOFOLIO AGUNAN FISIK
            </h3>
            <div className="bg-white border border-slate-200 p-4 font-mono text-xs md:text-sm text-slate-700 shadow-sm">
              <div className="mb-4 pb-2 border-b-2 border-slate-200">
                <span className="font-bold text-slate-800">Total Agunan Bermasalah (NPF) yang Diinspeksi : </span>
                <span className="font-bold">{agregasi?.totalAgunanDiinspeksi} Objek Agunan</span>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-start md:items-center flex-col md:flex-row border-b border-dashed border-slate-200 pb-2">
                  <span className="text-slate-600">1. Total Nilai Likuidasi Awal (Base NRV)</span>
                  <span className="font-bold text-slate-800">{formatCurrency(agregasi?.totalBaseNrv || 0)}</span>
                </div>
                <div className="flex justify-between items-start md:items-center flex-col md:flex-row pb-2">
                  <div className="flex flex-col">
                    <span className="text-slate-600">2. Total Erosi Fisik & Penalti Syariah</span>
                    <span className="text-[10px] text-slate-500 italic ml-4 mt-1">
                      (Terdiri dari biaya Ujrah perbaikan, depresiasi kerusakan, scrap fallback, & write-off Non-Halal)
                    </span>
                  </div>
                  <span className="font-bold text-red-600">-{formatCurrency(agregasi?.totalErosiFisik || 0)}</span>
                </div>
                <div className="flex justify-between items-center border-t-2 border-slate-300 pt-3 mt-1">
                  <span className="font-bold text-slate-900 uppercase">(=) FINAL ADJUSTED NRV (Nilai Siap Pakai)</span>
                  <span className="font-bold text-lg text-slate-900">{formatCurrency(agregasi?.finalAdjustedNrv || 0)}</span>
                </div>
              </div>

              <div className="mt-6 bg-[#FAFAFA] border-l-4 border-blue-500 p-3 text-xs text-slate-600">
                <span className="font-bold text-slate-700">*Catatan Audit:</span><br />
                Persentase depresiasi fisik portofolio secara agregat adalah sebesar <span className="font-bold text-slate-800">{agregasi?.persentaseDepresiasi}%</span>.
                Nilai {formatCurrency(agregasi?.finalAdjustedNrv || 0)} inilah yang akan didistribusikan ke Modul Alokasi
                dan Discounted Cash Flow (DCF).
              </div>
            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
            B. UJI PETIK INTEGRITAS (ZERO-FLOOR VALIDATION SAMPLE)
          </h3>
          <div className="bg-[#FFF9E6] border border-[#FDE047] p-4 md:p-5 shadow-sm font-mono text-xs md:text-sm text-slate-700">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-amber-200 pb-1">
                  <span className="col-span-1 text-amber-800">Agunan ID</span>
                  <span className="col-span-2 font-bold text-amber-900">: {sampleAudit?.agunanId}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-amber-200 pb-1">
                  <span className="col-span-1 text-amber-800">Jenis Aset</span>
                  <span className="col-span-2 font-bold text-amber-900">: {sampleAudit?.jenisAset}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 border-b border-dashed border-amber-200 pb-1">
                  <span className="col-span-1 text-amber-800">Status Syariah</span>
                  <span className="col-span-2 font-bold text-green-700">: {sampleAudit?.statusSyariah}</span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold underline mb-2 text-amber-900">Kalkulasi Depresiasi:</h4>
                <div className="flex justify-between border-b border-dashed border-amber-200 pb-1">
                  <span className="text-amber-800">- Base NRV (Nilai Appraisal Awal)</span>
                  <span className="font-bold text-amber-900">: {formatCurrency(sampleAudit?.baseNrv || 0)}</span>
                </div>
                <div className="flex justify-between border-b border-dashed border-amber-200 pb-1">
                  <span className="text-amber-800">- Estimasi Ujrah + Material Perbaikan</span>
                  <span className="font-bold text-amber-900">: {formatCurrency(sampleAudit?.estimasiBiaya || 0)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-amber-300">
              <h4 className="font-bold mb-2 text-amber-900">Eksekusi Engine:</h4>
              <p className="text-amber-800 mb-4 leading-relaxed">
                {sampleAudit?.keteranganEksekusi}
              </p>

              <div className="bg-white border border-amber-200 p-3 rounded shadow-sm">
                <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-2">
                  <span className="font-bold text-slate-700">Erosi Nilai Diakui</span>
                  <span className="font-bold text-red-600">={formatCurrency(sampleAudit?.erosiNilaiDiakui || 0)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-lg text-slate-800">Final Adjusted NRV</span>
                  <span className="font-bold text-lg text-slate-800">={formatCurrency(sampleAudit?.finalAdjustedNrv || 0)}</span>
                </div>
                <div className="mt-3 text-right">
                  <span className="text-[10px] md:text-xs font-bold text-green-700 bg-green-100 px-2 py-1 rounded border border-green-300">
                    {sampleAudit?.statusValidasi}
                  </span>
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
