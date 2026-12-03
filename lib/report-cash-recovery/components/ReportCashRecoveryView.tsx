"use client";

import React, { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReportCashRecoveryData } from "@/lib/report-cash-recovery/types/cashRecovery";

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

export default function ReportCashRecoveryView({
  initialData,
}: {
  initialData: ReportCashRecoveryData;
  initialTheme?: DashboardTheme | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const meta = initialData.meta || {};
  const data = initialData.data || [];
  const filterOpts = meta.filterOptions || {
    jenisAkad: [],
    tanggalLaporanCurrent: [],
    tanggalLaporanHistory: [],
  };

  const [periode, setPeriode] = useState(searchParams.get("periode") || meta.periode || "current");
  const [tanggalLaporan, setTanggalLaporan] = useState(meta.tanggalLaporan || "2025-11-30");
  const [jenisAkad, setJenisAkad] = useState(searchParams.get("jenisAkad") || "ALL");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  const totalItems = data.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  React.useEffect(() => {
    if (meta.periode) setPeriode(meta.periode);
  }, [meta.periode]);

  React.useEffect(() => {
    if (meta.tanggalLaporan) setTanggalLaporan(meta.tanggalLaporan);
  }, [meta.tanggalLaporan]);

  const handleFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (periode) params.set("periode", periode);
    else params.delete("periode");

    if (tanggalLaporan) params.set("tanggalLaporan", tanggalLaporan);
    else params.delete("tanggalLaporan");

    if (jenisAkad !== "ALL") params.set("jenisAkad", jenisAkad);
    else params.delete("jenisAkad");

    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    else params.delete("search");

    setCurrentPage(1);
    router.push(`?${params.toString()}`);
  };

  const buildExportUrl = (format: string) => {
    const params = new URLSearchParams();
    params.set("format", format);
    if (periode) params.set("periode", periode);
    if (tanggalLaporan) params.set("tanggalLaporan", tanggalLaporan);
    if (jenisAkad !== "ALL") params.set("jenisAkad", jenisAkad);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());

    return `/api/report/report-cash-recovery?${params.toString()}`;
  };

  const handleExportExcel = () => {
    window.location.href = buildExportUrl("excel");
  };

  const activePeriodeLabel = (meta.periode || periode) === "history" ? "History" : "Current";

  return (
    <div className="bg-[#F1F5F9] min-h-screen w-full p-4 md:p-5 space-y-4">
      {/* Card 1: Header */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 shadow-sm flex items-center justify-between">
        <h1 className="text-sm md:text-base font-bold text-slate-800">Report Cash Recovery</h1>
        <button
          type="button"
          onClick={() => router.back()}
          className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium px-3 py-1.5 rounded transition-colors"
        >
          &laquo; Kembali
        </button>
      </div>

      {/* Card 2: Filter & Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4">
        {/* Filter Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Periode</label>
            <select
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="border border-slate-300 rounded bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#24729E] h-[36px]"
            >
              <option value="current">Current</option>
              <option value="history">History</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Tanggal Laporan</label>
            <input
              type="date"
              value={tanggalLaporan}
              onChange={(e) => setTanggalLaporan(e.target.value)}
              className="border border-slate-300 rounded bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#24729E] h-[36px]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">Jenis Akad</label>
            <select
              value={jenisAkad}
              onChange={(e) => setJenisAkad(e.target.value)}
              className="border border-slate-300 rounded bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#24729E] h-[36px]"
            >
              <option value="ALL">Semua Akad</option>
              {filterOpts.jenisAkad?.map((o, idx) => (
                <option key={idx} value={o.sandi}>
                  {o.sandi} - {o.keterangan}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              onClick={handleFilter}
              className="w-full h-[36px] bg-[#24729E] hover:bg-[#1E5F85] text-white text-xs font-semibold px-4 py-2 rounded transition-colors shadow-sm"
            >
              View Report
            </button>
          </div>
        </div>

        {/* Toolbar Row */}
        <div className="border-t border-slate-200 pt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 px-2.5 py-1 rounded text-xs"
            >
              Prev
            </button>
            <span className="px-1 font-semibold text-slate-700">
              {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 px-2.5 py-1 rounded text-xs"
            >
              Next
            </button>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-300 rounded bg-white px-2 py-1 text-xs text-slate-800 focus:outline-none focus:border-[#24729E]"
            >
              <option value={10}>10 / hal</option>
              <option value={25}>25 / hal</option>
              <option value={50}>50 / hal</option>
              <option value={100}>100 / hal</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Find (No Rekening / CIF)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleFilter();
              }}
              className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#24729E] w-56"
            />
            <button
              type="button"
              onClick={handleFilter}
              className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium px-3 py-1.5 rounded transition-colors"
            >
              Find
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold px-3.5 py-1.5 rounded transition-colors shadow-sm"
            >
              Export Excel
            </button>
          </div>
        </div>
      </div>

      {/* Card 3: Data Table */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="mb-3">
          <h2 className="text-xs font-bold text-slate-800">Report Cash Recovery</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Periode: {activePeriodeLabel} | Tanggal Laporan: {meta.tanggalLaporan || "-"} | Total Data:{" "}
            {totalItems.toLocaleString("id-ID")}
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded">
          <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-[#2264A0] text-white">
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold text-center">No</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Tanggal Laporan</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Nomor Rekening</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">CIF</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Jenis Akad</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Kode Produk Kredit</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Kode Segment LGD</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Kode Valuta</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Tanggal Macet</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Tanggal Cut Off</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Tanggal Evaluasi Akhir</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Status Default</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold text-right">Start Default Balance</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold text-right">Evaluation Date Balance</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold text-right">Cash Payment Recovery</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Parameter 1</th>
                <th className="px-3 py-2.5 border-r border-[#1B5284] font-semibold">Parameter 2</th>
                <th className="px-3 py-2.5 font-semibold">Branch Code</th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={18} className="p-0 bg-white">
                    <div className="sticky left-0 max-w-[calc(100vw-6rem)] py-8 px-4 text-center text-xs font-medium text-slate-500 whitespace-normal">
                      Tidak ada data Cash Recovery yang ditemukan pada periode ini.
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2 border-r border-slate-200 text-center text-slate-700">
                      {(currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.tanggal_laporan || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 font-semibold text-slate-900">{row.nomor_rekening}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.cif}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.jenis_akad}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.keterangan_product || row.kode_produkkredit || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.keterangan_segment || row.kode_segment || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.kode_valuta}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.tanggal_macet || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.tanggal_cutoff || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.tanggal_evaluasiakhir || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.status_default}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-right text-slate-700">{formatCurrency(row.start_defaultbalance)}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-right text-slate-700">{formatCurrency(row.evaluation_datebalance)}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-right font-semibold text-[#059669]">{formatCurrency(row.cash_paymentrecovery)}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.parameter_1 || "-"}</td>
                    <td className="px-3 py-2 border-r border-slate-200 text-slate-700">{row.parameter_2 || "-"}</td>
                    <td className="px-3 py-2 text-slate-700">{row.branch_code}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
