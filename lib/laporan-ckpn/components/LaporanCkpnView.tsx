"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReportCkpnData } from "@/lib/laporan-ckpn/types/ckpn";
import { FileSpreadsheet, Filter, Search, Download, FileText, ChevronDown } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "decimal",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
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

export default function LaporanCkpnView({ initialData, initialTheme }: { initialData: ReportCkpnData, initialTheme?: DashboardTheme | null }) {

  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);
  const router = useRouter();
  const searchParams = useSearchParams();

  const meta = initialData.meta || {};
  const data = initialData.data || [];
  const filterOpts = meta.filterOptions || { periodeLaporan: [], segment: [], bucket: [], metodeCkpn: [] };

  const [startDate, setStartDate] = React.useState(meta.startDate || "2025-12-31");
  const [periodeLaporan, setPeriodeLaporan] = useState(searchParams.get("periodeLaporan") || "ALL");
  const [segment, setSegment] = useState(searchParams.get("segment") || "ALL");
  const [bucket, setBucket] = useState(searchParams.get("bucket") || "ALL");
  const [metodeCkpn, setMetodeCkpn] = useState(searchParams.get("metodeCkpn") || "ALL");
  const [jenisAkad, setJenisAkad] = useState(searchParams.get("jenisAkad") || "ALL");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [isExporting, setIsExporting] = React.useState(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  React.useEffect(() => {
    if (meta.startDate) setStartDate(meta.startDate);
  }, [meta.startDate]);

  React.useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery !== (searchParams.get("search") || "")) {
        const params = new URLSearchParams(searchParams.toString());
        if (searchQuery) params.set("search", searchQuery); else params.delete("search");
        router.push(`?${params.toString()}`);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, searchParams, router]);

  const handleFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("periodeStart", startDate);
    params.set("periodeEnd", startDate);

    if (periodeLaporan !== "ALL") params.set("periodeLaporan", periodeLaporan); else params.delete("periodeLaporan");
    if (segment !== "ALL") params.set("segment", segment); else params.delete("segment");
    if (bucket !== "ALL") params.set("bucket", bucket); else params.delete("bucket");
    if (metodeCkpn !== "ALL") params.set("metodeCkpn", metodeCkpn); else params.delete("metodeCkpn");
    if (jenisAkad !== "ALL") params.set("jenisAkad", jenisAkad); else params.delete("jenisAkad");
    if (searchQuery) params.set("search", searchQuery); else params.delete("search");

    router.push(`?${params.toString()}`);
  };

  const buildExportUrl = (format: string) => {
    const params = new URLSearchParams();
    params.set("format", format);
    params.set("periodeStart", startDate);
    params.set("periodeEnd", startDate);
    if (periodeLaporan !== "ALL") params.set("periodeLaporan", periodeLaporan);
    if (segment !== "ALL") params.set("segment", segment);
    if (bucket !== "ALL") params.set("bucket", bucket);
    if (metodeCkpn !== "ALL") params.set("metodeCkpn", metodeCkpn);
    if (jenisAkad !== "ALL") params.set("jenisAkad", jenisAkad);
    if (searchQuery) params.set("search", searchQuery);
    
    return `/api/report/laporan-ckpn?${params.toString()}`;
  };

  const handleExportExcel = () => {
    setIsDownloadOpen(false);
    window.location.href = buildExportUrl("excel");
  };

  const handleExportPdf = () => {
    setIsDownloadOpen(false);
    window.location.href = buildExportUrl("pdf");
  };

  return (
    <div className="bg-gray-100 min-h-screen w-full md:p-4">
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-md">

        {/* Header */}
        <div className="pt-8 pb-6 px-8 relative mb-2">
          <div className="text-center">
            <h1 className="text-2xl md:text-[28px] font-black text-slate-800 tracking-wider uppercase mb-2">
              {meta.bankName || "PT MADANI INTELSYSDATA - CORE RISK ENGINE"}
            </h1>
            <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest">
              REPORT CADANGAN KERUGIAN PENURUNAN NILAI (CKPN)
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
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Periode Laporan</span>
              <select
                value={periodeLaporan}
                onChange={(e) => setPeriodeLaporan(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              >
                <option value="ALL">Semua Periode</option>
                {filterOpts.periodeLaporan?.map((o: any, idx: number) => (
                  <option key={idx} value={o.sandi}>{o.keterangan}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Segment</span>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              >
                <option value="ALL">Semua Segment</option>
                {filterOpts.segment?.map((o: any, idx: number) => (
                  <option key={idx} value={o.sandi}>{o.keterangan}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bucket</span>
              <select
                value={bucket}
                onChange={(e) => setBucket(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              >
                <option value="ALL">Semua Bucket</option>
                {filterOpts.bucket?.map((o: any, idx: number) => (
                  <option key={idx} value={o.sandi}>{o.keterangan}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Metode Perhitungan CKPN</span>
              <select
                value={metodeCkpn}
                onChange={(e) => setMetodeCkpn(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              >
                <option value="ALL">Semua Metode</option>
                {filterOpts.metodeCkpn?.map((o: any, idx: number) => (
                  <option key={idx} value={o.sandi}>{o.keterangan}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Jenis Akad</span>
              <select
                value={jenisAkad}
                onChange={(e) => setJenisAkad(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C] h-[34px]"
              >
                <option value="ALL">Semua Akad</option>
                {filterOpts.jenisAkad?.map((o: any, idx: number) => (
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
            <div className="relative">
              <button
                style={{ backgroundColor: theme?.color_btn_dwnld || "#059669", color: "#ffffff" }}
                onClick={() => setIsDownloadOpen(!isDownloadOpen)}
                disabled={isExporting}
                className="hover:opacity-90 transition-opacity px-5 py-2.5 rounded font-bold text-xs shadow-sm disabled:opacity-50 flex items-center gap-2"
              >
                {isExporting ? (
                  <>Mengunduh...</>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Download
                    <ChevronDown className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>
              
              {isDownloadOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-50 border border-slate-200 py-1">
                  <button
                    onClick={() => {
                      setIsDownloadOpen(false);
                      handleExportExcel();
                    }}
                    className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    Excel (.xlsx)
                  </button>
                  <button
                    onClick={handleExportPdf}
                    className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4 text-red-600" />
                    PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="mx-8">
          {/* <div className="bg-[#F8F9FA] border-l-[4px] border-[#00966C] px-4 py-2.5 mb-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              DETAIL REPORT CKPN
            </h3>
          </div> */}

          {data.length === 0 ? (
            <div className="border-t-2 border-b-2 border-[#00966C] py-8 text-center bg-white">
              <p className="text-xs font-medium text-slate-600">Tidak ada data CKPN yang ditemukan pada periode ini.</p>
            </div>
          ) : (
            <>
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
                    placeholder="Cari No Kontrak / CIF..."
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
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Nomor Kontrak</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">CIF</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Nama Debitur</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Kode Cabang</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Segment</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">DPD</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Bucket</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Stage</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Jenis Valuta</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Plafond</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Outstanding</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Nilai Dalam Mata Uang Asal</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Nilai Agunan</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">EIR</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Status</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">ECL Individual</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">CKPN Normal Pokok</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">CKPN WORST Pokok</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">CKPN BEST Pokok</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">CKPN Normal Bunga</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">CKPN WORST Bunga</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">CKPN BEST Bunga</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">ECL Final</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">ECL Original</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">ECL FinalSystem</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Approve</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Flag StatusData</th>
                      <th className="px-4 py-3 font-bold uppercase text-xs tracking-wider">Periode Laporan</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {paginatedData.map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Nomor_Kontrak}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.CIF}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Nama_Debitur}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Kode_Cabang}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Segment}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.DPD}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Bucket}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-center font-bold text-slate-900">{row.Stage}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Jenis_Valuta}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.Plafond)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.Outstanding)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.Nilai_DalamMata_UangAsal)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.Nilai_Agunan)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{Number(row.EIR).toFixed(4)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-slate-800">{row.Status}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right font-bold text-slate-900">{formatCurrency(row.ECL_Individual)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.CKPN_Normal_Pokok)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.CKPN_WORST_Pokok)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.CKPN_BEST_Pokok)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.CKPN_Normal_Bunga)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.CKPN_WORST_Bunga)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.CKPN_BEST_Bunga)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right font-bold text-[#00966C]">{formatCurrency(row.ECL_Final)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.ECL_Original)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-right text-slate-800">{formatCurrency(row.ECL_FinalSystem)}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-center font-bold text-slate-800">{row.Approve}</td>
                        <td className="px-4 py-3 border-r border-slate-200 text-center font-bold text-slate-800">{row.Flag_StatusData}</td>
                        <td className="px-4 py-3 text-slate-800">{row.Periode_Laporan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls Bottom */}
              <div className="flex items-center justify-between py-4 bg-white px-4 border border-slate-200 rounded-b mt-[-1px]">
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
            </>
          )}
        </div>

      </div>
    </div>
  );
}
