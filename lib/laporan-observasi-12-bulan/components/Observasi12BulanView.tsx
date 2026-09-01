"use client";

import React from "react";
import { ReportObservasi12BulanData } from "@/lib/laporan-observasi-12-bulan/types/observasi12Bulan";
import { FileSpreadsheet, Calendar } from "lucide-react";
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

export default function Observasi12BulanView({ initialData , initialTheme }: { initialData: ReportObservasi12BulanData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const router = useRouter();
  const meta = initialData.meta || {};
  const populasi = initialData.populasiData;
  const realisasi = initialData.realisasiData;

  const handleExportExcel = () => {
    const qs = new URLSearchParams();
    if (meta.rawSnapshotDate) qs.set("date", meta.rawSnapshotDate);
    if (meta.rawTanggalCetak) qs.set("cetakDate", meta.rawTanggalCetak);
    window.location.href = `/api/report/laporan-observasi-12-bulan?${qs.toString()}`;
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
              LAPORAN REKONSILIASI PENUTUPAN JENDELA OBSERVASI 12 BULAN
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              (12-MONTH OBSERVATION MATURITY)
            </h3>
          </div>

          <div className="md:absolute md:top-8 md:right-8 mt-4 md:mt-0">
            <button style={{ backgroundColor: theme?.color_btn_dwnld || "#059669", color: "#ffffff" }}
              onClick={handleExportExcel}
              className="hover:opacity-90 transition-opacity hover: px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-2 w-full md:w-auto"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Excel
            </button>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>

        
        <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Modul Sistem</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.modulSistem}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
            <div className="relative">
              <input
                type="date"
                className="w-full h-full absolute inset-0 z-10 cursor-pointer"
                style={{ opacity: 0, color: 'transparent', background: 'transparent' }}
                value={meta.rawTanggalCetak || ""}
                onClick={(e) => {
                  if (typeof e.currentTarget.showPicker === 'function') {
                    try { e.currentTarget.showPicker(); } catch (err) { }
                  }
                }}
                onChange={(e) => {
                  // Keep existing date parameter when updating cetakDate
                  const url = new URL(window.location.href);
                  url.searchParams.set("cetakDate", e.target.value);
                  router.push(url.pathname + url.search);
                }}
              />
              <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words flex justify-between items-center">
                <span>{meta.tanggalCetak}</span>
                <Calendar className="w-4 h-4 text-slate-800" />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Snapshot (T0)</span>
            <div className="relative">
              <input
                type="date"
                className="w-full h-full absolute inset-0 z-10 cursor-pointer"
                style={{ opacity: 0, color: 'transparent', background: 'transparent' }}
                value={meta.rawSnapshotDate || ""}
                onClick={(e) => {
                  if (typeof e.currentTarget.showPicker === 'function') {
                    try { e.currentTarget.showPicker(); } catch (err) { }
                  }
                }}
                onChange={(e) => {
                  const url = new URL(window.location.href);
                  url.searchParams.set("date", e.target.value);
                  router.push(url.pathname + url.search);
                }}
              />
              <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words flex justify-between items-center">
                <span>{meta.tanggalSnapshot}</span>
                <Calendar className="w-4 h-4 text-slate-800" />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Batas Akhir Obs.</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.batasAkhirObservasi}
            </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. REKAPITULASI POPULASI YANG DIOBSERVASI
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row justify-between border-b border-dashed border-slate-300 pb-2">
                <span className="font-bold text-slate-800">1. Total Rekening Dibekukan (Awal Observasi)</span>
                <span className="font-bold">{populasi?.totalRekeningAwal.toLocaleString('id-ID')} Rekening</span>
              </div>

              <div className="pl-4 md:pl-6 space-y-2 border-b border-dashed border-slate-300 pb-2">
                <div className="flex flex-col md:flex-row justify-between">
                  <span className="text-slate-700">2. Rekening yang Dikeluarkan (Excluded Cohort)</span>
                  <span className="font-bold text-red-600">-{populasi?.totalExcluded.toLocaleString('id-ID')} Rekening</span>
                </div>
                <div className="flex flex-col md:flex-row justify-between text-slate-500 ml-4">
                  <span>a. Pelunasan Dipercepat (Early Payoff)</span>
                  <span>{populasi?.rincianExcluded.pelunasanDipercepat.toLocaleString('id-ID')} Rekening</span>
                </div>
                <div className="flex flex-col md:flex-row justify-between text-slate-500 ml-4">
                  <span>b. Pembatalan Fasilitas / Salah Input</span>
                  <span>{populasi?.rincianExcluded.pembatalanFasilitas.toLocaleString('id-ID')} Rekening</span>
                </div>
              </div>

              <div className="flex flex-col md:flex-row justify-between pt-2 border-t-2 border-slate-300 mt-2">
                <div className="flex flex-col">
                  <span className="font-bold text-slate-900">3. Total Rekening Valid untuk Backtesting (N)</span>
                  <span className="text-[10px] text-slate-500">(Poin 1 dikurangi Poin 2)</span>
                </div>
                <span className="font-bold text-lg text-slate-900">{populasi?.totalValidBacktesting.toLocaleString('id-ID')} Rekening</span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. HASIL REALISASI GAGAL BAYAR (ACTUAL DEFAULT TRACKING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-4">
              <p className="text-slate-600 mb-4 pb-2 border-b border-slate-200">
                Berdasarkan pemantauan otomatis <span className="font-bold">(Absorbing State Rule)</span> selama 12 bulan penuh:
              </p>

              <div className="flex flex-col md:flex-row justify-between border-b border-dashed border-slate-200 pb-2">
                <span className="font-bold text-green-700">Total Nasabah Tetap Lancar (Non-Default)</span>
                <span className="font-bold text-green-700">{realisasi?.totalNonDefault.toLocaleString('id-ID')} Rekening ({realisasi?.persentaseNonDefault}%)</span>
              </div>

              <div className="flex flex-col md:flex-row justify-between border-b border-dashed border-slate-200 pb-2">
                <span className="font-bold text-red-600">Total Nasabah Terbukti Gagal Bayar (Default)</span>
                <span className="font-bold text-red-600">{realisasi?.totalDefault.toLocaleString('id-ID')} Rekening ({realisasi?.persentaseDefault}%)</span>
              </div>

              <div className="mt-4 bg-slate-50 p-4 border border-slate-200 rounded">
                <h4 className="font-bold text-slate-800 mb-2 underline decoration-slate-300">Rincian Alasan Gagal Bayar:</h4>
                <div className="space-y-2">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Hit DPD &gt; 90 Hari dalam masa 12 Bulan</span>
                    <span className="font-bold">{realisasi?.rincianAlasanDefault.hitDpd90.toLocaleString('id-ID')} Rekening</span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Turun Kolektibilitas / Restrukturisasi Berat</span>
                    <span className="font-bold">{realisasi?.rincianAlasanDefault.turunKolektibilitas.toLocaleString('id-ID')} Rekening</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FFF9E6] border border-[#FDE047] p-4 md:p-5 shadow-sm">
            <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-3 border-b border-amber-200 pb-2">
              C. PERNYATAAN KEPATUHAN SISTEM
            </h3>
            <p className="text-amber-900 text-xs leading-relaxed font-medium text-justify">
              {initialData.pernyataanKepatuhan}
            </p>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
        </div>

        {/* Footer */}
        <div className="pb-8 text-center px-4 md:px-8">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest mb-1">
            Laporan ini adalah dokumen final yang dihasilkan sistem dan tidak dapat diubah.
          </p>
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest">
            Pengembang Sistem: PT Madani Intelsysdata
          </p>
          <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
            System Hash Code : {meta.wormSignature}
          </p>
        </div>

      </div>
    </div>
  );
}
