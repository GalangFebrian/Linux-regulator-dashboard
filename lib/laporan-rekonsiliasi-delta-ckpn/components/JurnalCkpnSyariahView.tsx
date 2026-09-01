"use client";

import React, { useState, useMemo } from "react";
import { ReportJurnalCkpnData } from "@/lib/laporan-rekonsiliasi-delta-ckpn/types/jurnalCkpn";
import { FileCheck, FileSpreadsheet, Calendar, Building, Search, Filter } from "lucide-react";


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

export default function JurnalCkpnSyariahView({
  initialData,
  initialAkad,
  initialAksi,
  initialSearch,
  initialTheme
}: {
  initialData: ReportJurnalCkpnData;
  initialAkad?: string;
  initialAksi?: string;
  initialSearch?: string;
  initialTheme?: DashboardTheme | null;
}) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const [startDate, setStartDate] = useState(initialData.meta.startDate || "2023-12-31");
  const [endDate, setEndDate] = useState(initialData.meta.endDate || "2023-12-31");
  const [selectedAkad, setSelectedAkad] = useState(initialAkad || "ALL");
  const [selectedAksi, setSelectedAksi] = useState(initialAksi || "ALL");
  const [searchQuery, setSearchQuery] = useState(initialSearch || "");
  const [isExporting, setIsExporting] = useState(false);

  const [itemsPerPage1, setItemsPerPage1] = useState(10);
  const [currentPage1, setCurrentPage1] = useState(1);
  const ringkasanData = initialData.ringkasanJurnal || [];

  const totalItems1 = ringkasanData.length;
  const totalPages1 = Math.ceil(totalItems1 / itemsPerPage1);

  const paginatedRingkasan = useMemo(() => {
    const startIndex = (currentPage1 - 1) * itemsPerPage1;
    return ringkasanData.slice(startIndex, startIndex + itemsPerPage1);
  }, [ringkasanData, currentPage1, itemsPerPage1]);

  const [itemsPerPage2, setItemsPerPage2] = useState(10);
  const [currentPage2, setCurrentPage2] = useState(1);
  const detailData = initialData.detailAuditTrail || [];

  const totalItems2 = detailData.length;
  const totalPages2 = Math.ceil(totalItems2 / itemsPerPage2);

  const paginatedDetail = useMemo(() => {
    const startIndex = (currentPage2 - 1) * itemsPerPage2;
    return detailData.slice(startIndex, startIndex + itemsPerPage2);
  }, [detailData, currentPage2, itemsPerPage2]);

  const uniqueAkadList = initialData.meta.akadList || [];
  const uniqueAksiList = initialData.meta.aksiList || [];

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/report/jurnal-ckpn-syariah?periodeStart=${startDate}&periodeEnd=${endDate}&akad=${selectedAkad}&aksi=${selectedAksi}&search=${searchQuery}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      // Ambil nama file dari header Content-Disposition jika ada
      const disposition = response.headers.get("Content-Disposition");
      let filename = `Jurnal_CKPN_${startDate.replace(/-/g, "")}_to_${endDate.replace(/-/g, "")}.xlsx`; // Fallback filename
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
              {initialData.meta.bankName || "PT BANK MUAMALAT INDONESIA TBK"}
            </h1>
            <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest">
              LAPORAN REKONSILIASI DELTA CKPN & INSTRUKSI JURNAL BERBASIS AKAD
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
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Jenis Akad</span>
              <select
                value={selectedAkad}
                onChange={(e) => setSelectedAkad(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C]"
              >
                <option value="ALL">Semua Akad ({uniqueAkadList.length})</option>
                {uniqueAkadList.map((akad) => (
                  <option key={akad} value={akad}>{akad}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Aksi Akuntansi</span>
              <select
                value={selectedAksi}
                onChange={(e) => setSelectedAksi(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C]"
              >
                <option value="ALL">Semua Aksi</option>
                {uniqueAksiList.map((aksi) => (
                  <option key={aksi} value={aksi}>{aksi}</option>
                ))}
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
                if (selectedAkad !== "ALL") params.set("akad", selectedAkad);
                if (selectedAksi !== "ALL") params.set("aksi", selectedAksi);
                if (searchQuery) params.set("search", searchQuery);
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
              className="hover:opacity-90 transition-opacity hover: px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm disabled:opacity-50 flex items-center gap-2"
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

        {ringkasanData.length === 0 && detailData.length === 0 ? (
          <div className="mx-8 border border-slate-200 rounded-md py-8 text-center bg-white shadow-sm">
            <p className="text-xs font-medium text-slate-500 italic">Data tidak tersedia pada tanggal terpilih</p>
          </div>
        ) : (
          <>
            {/* Table 1 Section */}
            <div className="mx-8 mb-10">
              <div className="bg-[#F8F9FA] border-l-[4px] border-[#00966C] px-4 py-2.5 mb-4">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  BAGIAN 1: RINGKASAN INTRUKSI JURNAL (JOURNAL VOUCHER SUMMARY)
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Sistem menampilkan Jurnal Neto per kombinasi Akad dan Aksi Akuntansi.
                </p>
              </div>

              {/* Pagination Controls Top 1 */}
              <div className="flex items-center justify-between pb-4 bg-white">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Tampilkan</span>
                  <select
                    value={itemsPerPage1}
                    onChange={(e) => {
                      setItemsPerPage1(Number(e.target.value));
                      setCurrentPage1(1);
                    }}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#00966C]"
                  >
                    <option value={10}>10</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Jenis Akad (Dinamis)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Aksi Akuntansi (Dinamis)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Total Delta (Nominal Rp)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">COA Debet (Dinamis)</th>
                      <th className="px-4 py-3 font-bold uppercase text-xs tracking-wider">COA Kredit (Dinamis)</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {paginatedRingkasan.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-4 text-center text-slate-500 italic border-b border-slate-200">Data tidak tersedia</td>
                      </tr>
                    ) : (
                      paginatedRingkasan.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 border-r border-slate-200 font-medium">{item.jenisAkad}</td>
                          <td className="px-4 py-3 border-r border-slate-200">
                            {item.aksiAkuntansi}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 border-r border-slate-200">{formatRupiah(item.totalDelta)}</td>
                          <td className="px-4 py-3 border-r border-slate-200 font-mono text-slate-700">{item.coaDebet}</td>
                          <td className="px-4 py-3 font-mono text-slate-700">{item.coaKredit}</td>
                        </tr>
                      ))
                    )}
                    <tr className="bg-[#F8F9FA] border-y-2 border-[#00966C] font-bold text-slate-800">
                      <td colSpan={2} className="px-4 py-3 border-r border-slate-200">TOTAL BANK</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-900 border-r border-slate-200 bg-[#FFF2CC]">{formatRupiah(initialData.summaryCards?.netDelta || 0)}</td>
                      <td colSpan={2} className="px-4 py-3"></td>
                    </tr>
                  </tbody>
                </table>
                {/* Pagination Controls 1 */}
                <div className="flex items-center justify-between py-4 bg-white mt-2">
                  <span className="text-xs text-slate-500 ml-2">Menampilkan {((currentPage1 - 1) * itemsPerPage1) + 1} - {Math.min(currentPage1 * itemsPerPage1, totalItems1)} dari {totalItems1} baris</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage1(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage1 === 1}
                      className="px-3 py-1 text-xs font-bold rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                    >
                      Sebelumnya
                    </button>
                    <span className="px-3 py-1 text-xs font-bold text-slate-700">{currentPage1} / {totalPages1}</span>
                    <button
                      onClick={() => setCurrentPage1(prev => Math.min(prev + 1, totalPages1))}
                      disabled={currentPage1 === totalPages1}
                      className="px-3 py-1 text-xs font-bold rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Table 2 Section */}
            <div className="mx-8">
              <div className="bg-[#F8F9FA] border-l-[4px] border-[#00966C] px-4 py-2.5 mb-4">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  BAGIAN 2: DETAIL VALIDASI DELTA & PEMETAAN COA PER FASILITAS (AUDIT TRAIL)
                </h3>
              </div>

              {/* Pagination Controls Top 2 */}
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 bg-white gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Tampilkan</span>
                  <select
                    value={itemsPerPage2}
                    onChange={(e) => {
                      setItemsPerPage2(Number(e.target.value));
                      setCurrentPage2(1);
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
                    placeholder="Cari Fasilitas / CIF..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="border border-slate-300 rounded px-3 py-1.5 text-xs w-full md:w-64 shadow-sm focus:outline-none focus:border-[#00875A]"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const params = new URLSearchParams(window.location.search);
                        params.set("periodeStart", startDate);
                        params.set("periodeEnd", endDate);
                        if (selectedAkad !== "ALL") params.set("akad", selectedAkad); else params.delete("akad");
                        if (selectedAksi !== "ALL") params.set("aksi", selectedAksi); else params.delete("aksi");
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
                      if (selectedAksi !== "ALL") params.set("aksi", selectedAksi); else params.delete("aksi");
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
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">No_Fasilitas</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">CIF</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Jenis Akad</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Stage</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">EAD Netto (Pur)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Target ECL (A)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Saldo CKPN (B)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Delta (A-B)</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Aksi Akunt</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">COA Debet (Mapped)</th>
                      <th className="px-4 py-3 font-bold uppercase text-xs tracking-wider">COA Kredit (Mapped)</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {(() => {
                      if (paginatedDetail.length === 0) {
                        return (
                          <tr>
                            <td colSpan={11} className="px-4 py-4 text-center text-slate-500 italic border-b border-slate-200">Data tidak tersedia</td>
                          </tr>
                        );
                      }

                      const groups: { akad: string; aksi: string; items: typeof paginatedDetail }[] = [];
                      paginatedDetail.forEach(item => {
                        const group = groups.find(g => g.akad === item.jenisAkad && g.aksi === item.aksiAkuntansi);
                        if (group) {
                          group.items.push(item);
                        } else {
                          groups.push({ akad: item.jenisAkad, aksi: item.aksiAkuntansi, items: [item] });
                        }
                      });

                      return groups.map((group) => {
                        const { akad, aksi, items } = group;
                        const subtotal = initialData.subtotalsByAkad?.find(s => s.jenisAkad === akad && s.aksiAkuntansi === aksi);
                        return (
                          <React.Fragment key={`${akad}-${aksi}`}>
                            {items.map((item, idx) => (
                              <tr key={`${akad}-${aksi}-${idx}`} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                                <td className="px-4 py-3 border-r border-slate-200 font-medium text-slate-900">{item.noFasilitas}</td>
                                <td className="px-4 py-3 border-r border-slate-200 font-medium text-slate-700">{item.cif}</td>
                                <td className="px-4 py-3 border-r border-slate-200 font-bold text-slate-800 bg-[#F3F4F6]">{item.jenisAkad}</td>
                                <td className="px-4 py-3 border-r border-slate-200 font-bold text-slate-700 text-center">{item.stage || "-"}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">{formatRupiah(item.eadNetto)}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">{formatRupiah(item.targetEcl)}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-700 border-r border-slate-200">{formatRupiah(item.saldoCkpn)}</td>
                                <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 border-r border-slate-200">{formatRupiah(item.delta)}</td>
                                <td className="px-4 py-3 text-center border-r border-slate-200 font-mono text-xs">
                                  <span className={`inline-block px-2 py-1 rounded ${item.aksiAkuntansi === 'REVERSAL (PULIH)' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                                    {item.aksiAkuntansi}
                                  </span>
                                </td>
                                <td className="px-4 py-3 border-r border-slate-200 font-mono text-slate-800 font-bold text-center">{item.coaDebet}</td>
                                <td className="px-4 py-3 font-mono text-slate-800 font-bold text-center">{item.coaKredit}</td>
                              </tr>
                            ))}
                            {subtotal && (
                              <tr className="bg-[#FFF2CC] border-y-2 border-[#FFC000] font-bold text-slate-800">
                                <td colSpan={4} className="px-4 py-3 border-r border-[#FFC000] uppercase text-right">SUBTOTAL {akad}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-900 border-r border-[#FFC000]">{formatRupiah(subtotal.sumEadNetto)}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-900 border-r border-[#FFC000]">{formatRupiah(subtotal.sumTargetEcl)}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-900 border-r border-[#FFC000]">{formatRupiah(subtotal.sumSaldoCkpn)}</td>
                                <td className="px-4 py-3 text-right font-mono text-slate-900 border-r border-[#FFC000]">{formatRupiah(subtotal.sumDelta)}</td>
                                <td className="px-4 py-3 text-center border-r border-[#FFC000] font-mono text-xs">
                                  <span className={`inline-block px-2 py-1 rounded ${subtotal.aksiAkuntansi === 'REVERSAL (PULIH)' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                                    {subtotal.aksiAkuntansi}
                                  </span>
                                </td>
                                <td colSpan={2} className="bg-[#FFF2CC]"></td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      });
                    })()}
                  </tbody>
                </table>

                {/* Pagination Controls 2 */}
                <div className="flex items-center justify-between py-4 bg-white mt-2">
                  <span className="text-xs text-slate-500 ml-2">Menampilkan {((currentPage2 - 1) * itemsPerPage2) + 1} - {Math.min(currentPage2 * itemsPerPage2, totalItems2)} dari {totalItems2} baris</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage2(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage2 === 1}
                      className="px-3 py-1 text-xs font-bold rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                    >
                      Sebelumnya
                    </button>
                    <span className="px-3 py-1 text-xs font-bold text-slate-700">{currentPage2} / {totalPages2}</span>
                    <button
                      onClick={() => setCurrentPage2(prev => Math.min(prev + 1, totalPages2))}
                      disabled={currentPage2 === totalPages2}
                      className="px-3 py-1 text-xs font-bold rounded bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

