"use client";

import React, { useState, useMemo } from "react";
import { ReportLgdFloorValidationData } from "@/lib/laporan-lgd-floor-validation/types/lgdFloorValidation";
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

export default function LgdFloorValidationView({ initialData , initialTheme }: { initialData: ReportLgdFloorValidationData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const [data] = useState(initialData.data || []);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [startDate, setStartDate] = useState((initialData.meta as any)?.startDate || "2023-12-31");
  const [endDate, setEndDate] = useState((initialData.meta as any)?.endDate || "2023-12-31");
  const [selectedAkad, setSelectedAkad] = useState((initialData.meta as any)?.akad || "ALL");
  const [selectedStatus, setSelectedStatus] = useState((initialData.meta as any)?.statusValidasi || "ALL");
  const [searchQuery, setSearchQuery] = useState((initialData.meta as any)?.searchQuery || "");
  const [isExporting, setIsExporting] = useState(false);
  const akadList = (initialData.meta as any)?.akadList || [];

  const totalItems = data.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatPercentage = (num: number) => {
    if (num < 0) {
      return `(${(Math.abs(num) * 100).toFixed(2)}%)`;
    }
    return `${(num * 100).toFixed(2)}%`;
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    const params = new URLSearchParams();
    params.set("periodeStart", startDate);
    params.set("periodeEnd", endDate);
    if (selectedAkad !== "ALL") params.set("akad", selectedAkad);
    if (selectedStatus !== "ALL") params.set("status", selectedStatus);
    if (searchQuery) params.set("search", searchQuery);

    try {
      const response = await fetch(`/api/report/lgd-floor-validation?${params.toString()}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `LGD FLOOR VALIDATION REPORT (ANTI-NEGATIVE LGD).xlsx`;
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
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      alert("Terjadi kesalahan saat mengunduh laporan.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-gray-100 min-h-screen w-full md:p-4">
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-md">
        {/* Header */}
      <div className="pt-8 pb-6 px-8 relative mb-2">
        <div className="text-center">
          <h1 className="text-2xl md:text-[28px] font-black text-slate-800 tracking-wider uppercase mb-2">
            {initialData.meta?.bankName || "PT BANK SYARIAH XYZ"}
          </h1>
          <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest">
            REPORT AUDIT: LGD FLOOR VALIDATION REPORT (ANTI-NEGATIVE LGD)
          </h2>
        </div>
        
      </div>

      <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>

        
      <div className="mx-8 mb-8 bg-[#F8F9FA] border border-slate-200 rounded p-4 flex flex-wrap items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-6">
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

          <div className="flex flex-col gap-1 hidden md:flex">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Jenis Akad</span>
            <select
              value={selectedAkad}
              onChange={(e) => setSelectedAkad(e.target.value)}
              className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C]"
            >
              <option value="ALL">ALL (Semua Akad)</option>
              {akadList.map((akad: string, idx: number) => (
                <option key={idx} value={akad}>{akad}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1 hidden md:flex">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status Validasi</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C]"
            >
              <option value="ALL">ALL (Semua Status)</option>
              <option value="PASS">PASS</option>
              <option value="FLOORED">FLOORED</option>
            </select>
          </div>

        </div>
        <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={() => {
              const params = new URLSearchParams();
              params.set("periodeStart", startDate);
              params.set("periodeEnd", endDate);
              params.set("akad", selectedAkad);
              params.set("status", selectedStatus);
              params.set("search", searchQuery);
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
            className="hover:opacity-90 transition-opacity hover: px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm disabled:opacity-70 flex items-center gap-2"
          >
            {isExporting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Mengunduh...
              </>
            ) : (
              <>
                <FileSpreadsheet className="w-4 h-4" />
                Download Excel
              </>
            )}
          </button>
          </div>
      </div>

        {/* Table Section */}
      <div className="mx-8">
        <div className="bg-[#F8F9FA] border-l-[4px] border-[#00966C] px-4 py-2.5 mb-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            REPORT AUDIT: DETAIL VALIDASI LGD FLOOR
          </h3>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 bg-white gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Tampilkan</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00966C]"
            >
              <option value={10}>10</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Cari CIF / No Fasilitas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border border-slate-300 rounded px-3 py-1.5 text-xs w-full md:w-64 shadow-sm focus:outline-none focus:border-[#00875A]"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const params = new URLSearchParams(window.location.search);
                  params.set("periodeStart", startDate);
                  params.set("periodeEnd", endDate);
                  if (selectedAkad !== "ALL") params.set("akad", selectedAkad); else params.delete("akad");
                  if (selectedStatus !== "ALL") params.set("status", selectedStatus); else params.delete("status");
                  if (searchQuery) params.set("search", searchQuery); else params.delete("search");
                  window.location.assign(`?${params.toString()}`);
                }
              }}
            />
            <button
              onClick={() => {
                const params = new URLSearchParams(window.location.search);
                params.set("periodeStart", startDate);
                params.set("periodeEnd", endDate);
                if (selectedAkad !== "ALL") params.set("akad", selectedAkad); else params.delete("akad");
                if (selectedStatus !== "ALL") params.set("status", selectedStatus); else params.delete("status");
                if (searchQuery) params.set("search", searchQuery); else params.delete("search");
                window.location.assign(`?${params.toString()}`);
              }}
              className="bg-[#059669] text-white hover:bg-[#006e4a]  px-4 py-1.5 rounded font-bold text-xs transition-colors shadow-sm whitespace-nowrap"
            >
              Cari
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">CIF</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">No. Fasilitas</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Akad</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Stage</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">EAD Netto</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Net Rec. (NRV)</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">LGD Raw</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Floor Limit</th>
                <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">LGD Final</th>
                <th className="px-4 py-3 font-bold uppercase text-xs tracking-wider text-center">Status Validasi</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500 italic text-xs">
                    Data tidak tersedia
                  </td>
                </tr>
              ) : (
                paginatedData.map((item, idx) => {
                  const isFloored = item.statusValidasi.includes("FLOORED");
                  return (
                    <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 border-r border-slate-200 font-medium text-slate-800">{item.noCif}</td>
                      <td className="px-4 py-3 border-r border-slate-200 font-medium text-slate-800">{item.noFasilitas}</td>
                      <td className="px-4 py-3 font-medium text-slate-800 border-r border-slate-200">{item.akad}</td>
                      <td className="px-4 py-3 font-medium text-slate-800 border-r border-slate-200 text-center">{item.stage || "-"}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">Rp {formatRupiah(item.eadNetto)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">Rp {formatRupiah(item.nrv)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">{formatPercentage(item.lgdRaw)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">{formatPercentage(item.floorLimit)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">{formatPercentage(item.lgdFinal)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-1 rounded shadow-sm text-white ${isFloored ? 'bg-red-600 ' : 'bg-emerald-600 '
                          }`}>
                          {isFloored ? 'FLOORED' : 'PASS'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {data.length > 0 && (
            <div className="flex items-center justify-between py-4 bg-white px-4">
              <span className="text-xs text-slate-500">Menampilkan {((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalItems)} dari {totalItems} baris</span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-xs font-bold rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                >
                  Sebelumnya
                </button>
                <span className="px-3 py-1 text-xs font-bold text-slate-700">{currentPage} / {totalPages}</span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-xs font-bold rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Catatan Audit */}
      <div className="mx-8 mt-4 mb-8">
        <div className="border border-blue-200 border-l-[4px] border-l-blue-600 bg-[#EFF6FF] rounded-md p-4 text-xs text-blue-800 leading-relaxed font-medium">
          <p className="font-bold text-blue-900 mb-2 uppercase tracking-wide">CATATAN AUDIT KONSERVATISME & RISK MANAGEMENT:</p>
          <ol className="list-decimal pl-4 space-y-2">
            <li><strong className="text-blue-900">STATUS [RED FLAG] FLOORED:</strong> Mengindikasikan bahwa nilai Net Recovery melebihi EAD Netto (LGD Negatif).</li>
            <li><strong className="text-blue-900">ANTI-NEGATIVE INTERVENTION:</strong> Sesuai prinsip konservatisme PSAK 413, Bank tidak mengakui keuntungan (negative impairment) dari fasilitas default. Oleh karena itu, sistem secara otomatis menaikkan LGD Raw menjadi setara dengan Floor Limit (0.00%).</li>
          </ol>
        </div>
      </div>
        </div>
      </div>
  );
}

