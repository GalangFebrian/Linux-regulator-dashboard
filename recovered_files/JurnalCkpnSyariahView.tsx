"use client";

import { useState, useMemo, useEffect } from "react";
import {
  FileSpreadsheet,
  Search,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Layers,
  Building,
  Calendar,
  Filter,
  FileCheck,
  Info,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ReportJurnalCkpnData,
  MASTER_COA_SYARIAH,
} from "@/app/types/jurnalCkpn";

interface Props {
  initialData: ReportJurnalCkpnData;
}

export default function JurnalCkpnSyariahView({ initialData }: Props) {
  const data = initialData;
  const searchParams = useSearchParams();
  const [selectedAkad, setSelectedAkad] = useState<string>(searchParams.get("akad") || "ALL");
  const [selectedAksi, setSelectedAksi] = useState<string>(searchParams.get("aksi") || "ALL");
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get("search") || "");
  const [snapshotDate, setSnapshotDate] = useState<string>(data.meta.snapshotDate);

  useEffect(() => {
    setSnapshotDate(data.meta.snapshotDate);
  }, [data.meta.snapshotDate]);

  const router = useRouter();
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [currentPage1, setCurrentPage1] = useState<number>(1);
  const [itemsPerPage1, setItemsPerPage1] = useState<number>(10);
  const [currentPage2, setCurrentPage2] = useState<number>(1);
  const [itemsPerPage2, setItemsPerPage2] = useState<number>(10);

  // Reset pagination on filter change
  useEffect(() => {
    setCurrentPage1(1);
    setCurrentPage2(1);
  }, [selectedAkad, selectedAksi, searchQuery]);

  // Format currency Helper (tanpa Rp)
  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatShortRp = (num: number) => {
    const absVal = Math.abs(num);
    if (absVal >= 1e12) return (num / 1e12).toFixed(2) + " T";
    if (absVal >= 1e9) return (num / 1e9).toFixed(2) + " M";
    if (absVal >= 1e6) return (num / 1e6).toFixed(2) + " Jt";
    return num.toLocaleString("id-ID");
  };

  // Detail Audit Trail dari server (sudah terfilter)
  const filteredDetail = data.detailAuditTrail;

  const totalItems2 = filteredDetail.length;
  const totalPages2 = Math.ceil(totalItems2 / itemsPerPage2) || 1;

  const paginatedDetail = useMemo(() => {
    const startIndex = (currentPage2 - 1) * itemsPerPage2;
    return filteredDetail.slice(startIndex, startIndex + itemsPerPage2);
  }, [filteredDetail, currentPage2, itemsPerPage2]);

  // Ringkasan Jurnal dari server (sudah terfilter)
  const filteredRingkasan = data.ringkasanJurnal;

  const totalItems1 = filteredRingkasan.length;
  const totalPages1 = Math.ceil(totalItems1 / itemsPerPage1) || 1;

  const paginatedRingkasan = useMemo(() => {
    const startIndex = (currentPage1 - 1) * itemsPerPage1;
    return filteredRingkasan.slice(startIndex, startIndex + itemsPerPage1);
  }, [filteredRingkasan, currentPage1, itemsPerPage1]);

  // Handle Export Excel
  const handleExportExcel = () => {
    setIsExporting(true);
    const url = `/api/export/jurnal-ckpn-syariah?periode=${encodeURIComponent(snapshotDate)}`;
    window.open(url, "_blank");
    setTimeout(() => setIsExporting(false), 1500);
  };

  // Dynamic list of available Akad
  const uniqueAkadList = data.meta.akadList || [];

  const uniqueAksiList = useMemo(() => {
    return Array.from(new Set(data.detailAuditTrail.map((d) => d.aksiAkuntansi)));
  }, [data.detailAuditTrail]);

  return (
    <div className="space-y-6">
      {/* Unified Header & Filter Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden p-4 space-y-4">
        {/* Purple Banner */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-[#5A125A] p-6 rounded-xl">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-white">
              {data.meta.bankName || "PT Bank Syariah"}
            </h1>
            <p className="text-sm text-white/90">
              Laporan Rekonsiliasi Delta CKPN & Instruksi Jurnal Berbasis Akad
            </p>
          </div>

          {/* Export Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportExcel}
              disabled={isExporting}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-600 disabled:opacity-70 shadow-sm"
            >
              {isExporting ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              Download Excel
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end px-2 pb-2">
          <div className="flex-1 min-w-[150px]">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1.5">
              <Calendar className="w-3.5 h-3.5" /> Tanggal Snapshot
            </label>
            <input
              type="date"
              value={snapshotDate.includes("Des") ? "2023-12-31" : snapshotDate}
              onChange={(e) => setSnapshotDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#5A125A] focus:border-[#5A125A]"
            />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1.5">
              <Building className="w-3.5 h-3.5" /> Jenis Akad
            </label>
            <select
              value={selectedAkad}
              onChange={(e) => setSelectedAkad(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#5A125A] focus:outline-none focus:ring-1 focus:ring-[#5A125A]"
            >
              <option value="ALL">Semua Akad ({uniqueAkadList.length})</option>
              {uniqueAkadList.map((akad) => (
                <option key={akad} value={akad}>
                  Akad {akad}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1.5">
              <Building className="w-3.5 h-3.5" /> Aksi Akuntansi
            </label>
            <select
              value={selectedAksi}
              onChange={(e) => setSelectedAksi(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#5A125A] focus:outline-none focus:ring-1 focus:ring-[#5A125A]"
            >
              <option value="ALL">Semua Aksi</option>
              {uniqueAksiList.map((aksi) => (
                <option key={aksi} value={aksi}>
                  {aksi}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-[1.5]">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-1.5">
              <Search className="w-3.5 h-3.5" /> Fasilitas / CIF
            </label>
            <input
              type="text"
              placeholder="Cari No Fasilitas atau CIF..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#5A125A] focus:outline-none focus:ring-1 focus:ring-[#5A125A]"
            />
          </div>
          <div className="flex-none">
            <button
              onClick={() => {
                const params = new URLSearchParams();
                params.set("periode", snapshotDate);
                if (selectedAkad !== "ALL") params.set("akad", selectedAkad);
                if (selectedAksi !== "ALL") params.set("aksi", selectedAksi);
                if (searchQuery) params.set("search", searchQuery);
                window.location.assign(`?${params.toString()}`);
              }}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#5A125A] px-6 py-2 text-xs font-bold text-white hover:bg-[#4a0e4a] transition-colors whitespace-nowrap shadow-sm w-full lg:w-auto h-[34px]"
            >
              <Filter className="w-3.5 h-3.5" />
              Terapkan Filter
            </button>
          </div>
        </div>
      </div>

      {filteredDetail.length === 0 && data.detailAuditTrail.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <FileSpreadsheet className="mx-auto h-12 w-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-bold text-slate-900">Data Tidak Ditemukan</h3>
          <p className="mt-2 text-sm text-slate-500">
            Tidak ada instruksi jurnal CKPN untuk periode tanggal <strong>{snapshotDate}</strong>.
            Silakan pilih tanggal lain yang memiliki data di database.
          </p>
        </div>
      ) : (
        <>
          {/* TAMPILAN 1: Ringkasan Jurnal (Sheet 1) */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between bg-[#5A125A] px-6 py-4">
              <div className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-white/90" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    BAGIAN 1: RINGKASAN INTRUKSI JURNAL (JOURNAL VOUCHER SUMMARY)
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/80">Tampilkan</span>
                  <select
                    value={itemsPerPage1}
                    onChange={(e) => {
                      setItemsPerPage1(Number(e.target.value));
                      setCurrentPage1(1);
                    }}
                    className="rounded border border-white bg-white px-2 py-1 text-xs font-semibold text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#5A125A]"
                  >
                    <option value={10}>10</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={250}>250</option>
                    <option value={500}>500</option>
                  </select>
                </div>
                <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[#5A125A] shadow-sm">
                  {filteredRingkasan.length} Baris
                </span>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white font-bold">
                      <th className="px-3 py-3 rounded-tl-lg text-center w-12">No</th>
                      <th className="px-4 py-3">Jenis Akad</th>
                      <th className="px-4 py-3">Aksi Akuntansi</th>
                      <th className="px-4 py-3 text-right">Total Delta (Nominal Rp)</th>
                      <th className="px-4 py-3">COA Debet (Mapped)</th>
                      <th className="px-4 py-3 rounded-tr-lg">COA Kredit (Mapped)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedRingkasan.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-3 py-3 text-center font-semibold text-slate-900">{item.no}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{item.jenisAkad}</td>
                        <td className="px-4 py-3 text-slate-900">
                          {item.aksiAkuntansi}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                          {formatRupiah(item.totalDelta)}
                        </td>
                        <td className="px-4 py-3 font-mono text-emerald-700 bg-emerald-50/50 rounded">
                          {item.coaDebet}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-900 bg-slate-50 rounded">
                          {item.coaKredit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-900 text-xs">
                      <td colSpan={3} className="px-4 py-3 text-left">
                        TOTAL BANK
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-800">
                        {formatRupiah(data.summaryCards.netDelta)}
                      </td>
                      <td colSpan={2} className="px-4 py-3 text-xs text-slate-500 font-normal">
                        
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Table 1 Bottom Pagination */}
              <div className="flex items-center justify-end mt-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-slate-500">
                    Halaman <span className="font-bold text-slate-700">{currentPage1}</span> dari <span className="font-bold text-slate-700">{totalPages1}</span>
                    <span className="ml-2 text-[10px] text-slate-400">({totalItems1} Total baris)</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage1(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage1 === 1}
                      className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Sebelumnya
                    </button>
                    <button
                      onClick={() => setCurrentPage1(prev => Math.min(prev + 1, totalPages1))}
                      disabled={currentPage1 === totalPages1}
                      className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* TAMPILAN 2: Detail Audit Trail (Sheet 2) */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between bg-[#5A125A] px-6 py-4">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-white/90" />
                <div>
                  <h2 className="text-base font-bold text-white">
                    BAGIAN 2: DETAIL VALIDASI DELTA & PEMETAAN COA PER FASILITAS (AUDIT TRAIL)
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/80">Tampilkan</span>
                  <select
                    value={itemsPerPage2}
                    onChange={(e) => {
                      setItemsPerPage2(Number(e.target.value));
                      setCurrentPage2(1);
                    }}
                    className="rounded border border-white bg-white px-2 py-1 text-xs font-semibold text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#5A125A]"
                  >
                    <option value={10}>10</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={250}>250</option>
                    <option value={500}>500</option>
                  </select>
                </div>
                <span className="rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[#5A125A] shadow-sm">
                  {filteredDetail.length} Fasilitas
                </span>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-emerald-950 text-white font-bold">
                      <th className="px-3 py-3 rounded-tl-lg">No Fasilitas</th>
                      <th className="px-3 py-3">CIF</th>
                      <th className="px-3 py-3">Jenis Akad</th>
                      <th className="px-3 py-3 text-right">EAD Netto</th>
                      <th className="px-3 py-3 text-right">Target ECL (A)</th>
                      <th className="px-3 py-3 text-right">Saldo CKPN (B)</th>
                      <th className="px-3 py-3 text-right">Delta (A-B)</th>
                      <th className="px-3 py-3 text-center">Aksi Akuntansi</th>
                      <th className="px-3 py-3">COA Debet</th>
                      <th className="px-3 py-3">COA Kredit</th>
                      <th className="px-3 py-3 rounded-tr-lg">Narasi Jurnal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedDetail.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-3 py-2.5 font-bold font-mono text-emerald-900">{item.noFasilitas}</td>
                        <td className="px-3 py-2.5 font-mono text-slate-900">{item.cif}</td>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">{item.jenisAkad}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{formatRupiah(item.eadNetto)}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{formatRupiah(item.targetEcl)}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-900">{formatRupiah(item.saldoCkpn)}</td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-bold ${item.delta >= 0 ? "text-emerald-700" : "text-amber-700"
                            }`}
                        >
                          {item.delta >= 0 ? `+${formatRupiah(item.delta)}` : formatRupiah(item.delta)}
                        </td>
                        <td className="px-3 py-2.5 text-center text-slate-900">
                          {item.aksiAkuntansi}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-900 max-w-[200px] truncate" title={item.coaDebet}>
                          {item.coaDebet}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-slate-900 max-w-[200px] truncate" title={item.coaKredit}>
                          {item.coaKredit}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-900 text-[11px]">{item.narasiJurnal}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    {/* Subtotals by Akad Section */}
                    {data.subtotalsByAkad.map((sub, idx) => (
                      <tr key={idx} className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-900 text-xs">
                        <td colSpan={3} className="px-3 py-3 text-left">
                          SUBTOTAL {sub.jenisAkad}
                        </td>
                        <td className="px-3 py-3 text-right font-mono">{formatRupiah(sub.sumEadNetto)}</td>
                        <td className="px-3 py-3 text-right font-mono">{formatRupiah(sub.sumTargetEcl)}</td>
                        <td className="px-3 py-3 text-right font-mono">{formatRupiah(sub.sumSaldoCkpn)}</td>
                        <td className="px-3 py-3 text-right font-mono text-emerald-800">
                          {formatRupiah(sub.sumDelta)}
                        </td>
                        <td colSpan={4} className="px-3 py-3 text-slate-500 font-normal text-left">
                          
                        </td>
                      </tr>
                    ))}
                  </tfoot>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center justify-end mt-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-4">
                  <span className="text-xs text-slate-500">
                    Halaman <span className="font-bold text-slate-700">{currentPage2}</span> dari <span className="font-bold text-slate-700">{totalPages2}</span>
                    <span className="ml-2 text-[10px] text-slate-400">({totalItems2} Total baris)</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage2(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage2 === 1}
                      className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Sebelumnya
                    </button>
                    <button
                      onClick={() => setCurrentPage2(prev => Math.min(prev + 1, totalPages2))}
                      disabled={currentPage2 === totalPages2}
                      className="rounded border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
