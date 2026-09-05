"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReportRincianRecoveryLgdData } from "@/lib/laporan-rincian-komponen-recovery-LGD/types/rincianRecoveryLgd";
import { FileSpreadsheet, Filter, Search, Download, FileText, ChevronDown, AlertTriangle } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatPercent = (value: number) => {
  return (value * 100).toFixed(2) + "%";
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

export default function RincianKomponenRecoveryLgdView({
  initialData,
  initialTheme
}: {
  initialData: ReportRincianRecoveryLgdData,
  initialTheme?: DashboardTheme | null
}) {
  const [theme] = useState<DashboardTheme | null>(initialTheme || null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const meta = initialData.meta || {};
  const data = initialData.data || [];
  const filterOpts = meta.filterOptions || { akad: [] };

  const [akad, setAkad] = useState(searchParams.get("akad") || "ALL");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [tanggalData, setTanggalData] = useState(meta.tanggalPosisiData || "2026-08-31");
  const [isExporting, setIsExporting] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  React.useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery !== (searchParams.get("search") || "")) {
        const params = new URLSearchParams(searchParams.toString());
        if (searchQuery) params.set("search", searchQuery); else params.delete("search");
        router.push(`?${params.toString()}`);
        setCurrentPage(1);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, searchParams, router]);

  const handleFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (akad !== "ALL") params.set("akad", akad); else params.delete("akad");
    if (searchQuery) params.set("search", searchQuery); else params.delete("search");
    router.push(`?${params.toString()}`);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      if (akad !== "ALL") params.set("akad", akad);
      if (searchQuery) params.set("search", searchQuery);
      
      const res = await fetch(`/api/report/laporan-rincian-komponen-recovery-LGD?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to download");
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "RINCIAN KOMPONEN RECOVERY LGD (RIIL MUAMALAH).xlsx";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Failed to export to excel", error);
      alert("Terjadi kesalahan saat mengunduh Excel.");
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
              {meta.bankName || "PT MADANI INTELSYSDATA"}
            </h1>
            <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest">
              FIXED REPORT OPERASIONAL: RINCIAN KOMPONEN RECOVERY LGD (RIIL MUAMALAH)
            </h2>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>

        {/* Filters */}
        <div className="mx-8 mb-8 bg-[#F8F9FA] border border-slate-200 rounded p-4 flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Data</span>
              <input
                type="date"
                value={tanggalData}
                onChange={(e) => setTanggalData(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Jenis Akad</span>
              <select
                value={akad}
                onChange={(e) => setAkad(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              >
                <option value="ALL">Semua Akad</option>
                {filterOpts.akad?.map((o: any, idx: number) => (
                  <option key={idx} value={o.sandi}>{o.keterangan}</option>
                ))}
              </select>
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
            <button
              style={{ backgroundColor: theme?.color_btn_dwnld || "#059669", color: "#ffffff" }}
              onClick={handleExportExcel}
              disabled={isExporting}
              className="hover:opacity-90 transition-opacity px-5 py-2.5 rounded font-bold text-xs shadow-sm disabled:opacity-50 flex items-center gap-2"
            >
              {isExporting ? (
                <>Mengunduh...</>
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
          {/* Pagination Controls Top */}
          <div className="flex items-center justify-between pb-4 bg-white">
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

            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Search className="w-4 h-4 text-slate-400" />
              </div>
              <input
                type="text"
                placeholder="Cari No Fasilitas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleFilter();
                }}
                className="border border-slate-300 rounded bg-white pl-9 pr-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] w-64"
              />
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded">
            <table className="w-full text-left text-xs border-collapse font-mono whitespace-nowrap">
              <thead>
                <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">No. Fasilitas</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Akad</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">EAD Macet</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Cash Recovery</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Collateral</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Haircut %</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Direct Cost</th>
                  <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Net Agunan</th>
                  <th className="px-4 py-3 font-bold uppercase text-xs tracking-wider text-right">Total Net Recovery</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-xs font-medium text-slate-600 border-b border-slate-200">
                      Data Tidak Tersedia
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((row, idx) => (
                    <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.noFasilitas}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.akad}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.eadMacet)}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.cashRecovery)}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.collateral)}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatPercent(row.haircut)}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.directCost)}</td>
                      <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.netAgunan)}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-800">{formatCurrency(row.totalNetRecovery)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Pagination Controls Bottom */}
            <div className="flex items-center justify-between py-4 bg-white px-4 border-t border-slate-200">
              <span className="text-xs text-slate-500">Menampilkan {totalItems === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, totalItems)} dari {totalItems} baris</span>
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
          </div>
        </div>
        {/* Catatan Audit Footer */}
        <div className="px-4 md:px-8">
          <div className="mt-4 bg-[#f8fafc] border border-slate-300 rounded-md p-5 flex items-start gap-4 shadow-sm mb-4">
            <AlertTriangle className="text-slate-800 flex-shrink-0 mt-1" size={28} strokeWidth={2} />
            <p className="text-base md:text-lg text-slate-800 font-medium leading-relaxed">
              <span className="font-bold text-red-600">* CATATAN AUDIT:</span> Laporan ini murni memproses fasilitas gagal bayar di Stage 2. Seluruh komponen pemulihan didasarkan pada penerimaan kas riil dan likuidasi agunan tanpa perhitungan diskonto (bunga/riba) fiktif.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
