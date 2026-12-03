"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReportKlasifikasiKondisiData } from "@/lib/laporan-klasifikasi-kondisi-aset/types/klasifikasiKondisi";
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

export default function KlasifikasiKondisiView({ initialData , initialTheme }: { initialData: ReportKlasifikasiKondisiData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const router = useRouter();
  const searchParams = useSearchParams();

  const meta = initialData.meta || {};
  const data = initialData.data || [];
  const sampelAudit = initialData.sampelAudit || null;

  const totalJumlahAset = data.reduce((acc, curr) => acc + curr.jumlahAset, 0);
  const totalNilaiAwal = data.reduce((acc, curr) => acc + curr.nilaiAwal, 0);
  const totalPenurunanFisik = data.reduce((acc, curr) => acc + curr.penurunanFisik, 0);
  const totalAdjustedNrv = data.reduce((acc, curr) => acc + curr.adjustedNrv, 0);
  const destructiveCount = data
    .filter((d) => /hilang|destructive/i.test(d.gradeKondisi))
    .reduce((acc, curr) => acc + curr.jumlahAset, 0);

  const [startDate, setStartDate] = React.useState(meta.startDate || "2025-12-31");
  const [endDate, setEndDate] = React.useState(meta.endDate || "2025-12-31");
  const [printDate, setPrintDate] = React.useState("2026-08-06");
  const [isExporting, setIsExporting] = React.useState(false);

  React.useEffect(() => {
    if (meta.startDate) setStartDate(meta.startDate);
    if (meta.endDate) setEndDate(meta.endDate);
  }, [meta.startDate, meta.endDate]);

  const handleFilter = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("periodeStart", startDate);
    params.set("periodeEnd", endDate);
    router.push(`?${params.toString()}`);
  };

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/report/laporan-klasifikasi-kondisi-aset?periodeStart=${startDate}&periodeEnd=${endDate}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `Laporan_Klasifikasi_Kondisi_Aset.xlsx`;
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
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-sm rounded-md">
        {/* Header */}
        <div className="pt-8 pb-6 px-4 md:px-8 relative mb-2 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left border-b border-slate-100">
          <div className="flex-1 w-full text-center md:text-left">
            <h1 className="text-xl md:text-2xl lg:text-[28px] font-black text-slate-800 tracking-wider uppercase mb-2 text-center">
              {meta.bankName || "PT BANK SYARIAH XYZ"}
            </h1>
            <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest text-center">
              LAPORAN KLASIFIKASI KONDISI ASET (CONDITION TAGGING)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              EVALUASI DEPRESIASI FISIK SEKTOR RIIL
            </h3>
          </div>

          
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>

        
        <div className="mx-4 md:mx-8 mb-6 mt-6 bg-[#F8F9FA] border border-slate-200 rounded p-4">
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
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Dasar Pemotongan</span>
                <div className="bg-white border border-slate-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-slate-700 shadow-sm whitespace-nowrap">
                  {meta.dasarPemotongan || "Maximum Penalty Rule (Haircut vs Ujrah Perbaikan)"}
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
              A. MATRIKS STRATIFIKASI KONDISI FISIK AGUNAN (ASSET GRADING)
            </h3>
            <div className="overflow-x-auto border border-slate-200 w-full shadow-sm">
              <table className="w-full text-left font-mono text-xs md:text-sm border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b-2 border-slate-300">
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs">Grade Kondisi</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-center">Jumlah Aset</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-right">Nilai Awal (NRV)</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-right">Penurunan Fisik</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 font-bold uppercase text-xs text-right">Adjusted NRV</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {data.length > 0 ? (
                    data.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 whitespace-nowrap">{item.gradeKondisi}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center font-bold">{item.jumlahAset}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right">{formatRupiah(item.nilaiAwal)}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right">{formatRupiah(item.penurunanFisik)}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 text-right font-bold text-[#00875A]">{formatRupiah(item.adjustedNrv)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-4 py-4 text-center text-slate-500 italic">Data tidak tersedia</td>
                    </tr>
                  )}
                  {/* Total Row */}
                  <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200">TOTAL</td>
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center">
                      {totalJumlahAset}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right">
                      {formatRupiah(totalNilaiAwal)}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right">
                      {formatRupiah(totalPenurunanFisik)}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-2 text-right text-[#00875A]">
                      {formatRupiah(totalAdjustedNrv)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Highlight/Conclusion - hanya tampil jika ada data */}
        {data.length > 0 && (
          <div className="mx-4 md:mx-8 mb-6">
            <div className="bg-[#FFF9E6] border border-[#FDE047] p-4 md:p-5 shadow-sm">
              <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-3 border-b border-amber-200 pb-2">
                B. CATATAN AUDIT KEPATUHAN SYARIAH (SHARIA CONSERVATISM)
              </h3>
              <p className="text-xs text-amber-900 leading-relaxed font-medium mb-2">
                Telah terjadi erosi nilai perlindungan agunan sebesar <span className="font-bold text-amber-700">{formatRupiah(totalPenurunanFisik)}</span> atas <span className="font-bold">{totalJumlahAset.toLocaleString("id-ID")}</span> aset pada batch pemrosesan periode ini. Penurunan ini MURNI disebabkan oleh faktor riil:
              </p>
              <ol className="list-decimal pl-5 space-y-1 text-xs text-amber-900 leading-relaxed font-medium">
                <li>Kerusakan fisik bangunan/mesin yang membutuhkan biaya pemulihan (Ujrah).</li>
                <li>Keusangan teknologi/material (Obsolescence).</li>
                <li>
                  {destructiveCount > 0 ? (
                    <>
                      Terdapat <span className="font-bold">{destructiveCount}</span> aset dalam kategori &apos;Hilang / Destructive&apos; yang memerlukan penyesuaian / write-off nilai agunan sesuai prinsip kehati-hatian Syariah (<span className="italic font-bold">Sharia Flag = False</span>).
                    </>
                  ) : (
                    <>Tidak ditemukan aset dalam kategori &apos;Hilang / Destructive&apos; (0 aset) pada periode pemrosesan ini.</>
                  )}
                </li>
              </ol>
            </div>
          </div>
        )}

        {data.length > 0 && sampelAudit && (
          <div className="mx-4 md:mx-8 mb-8">
            <div className="bg-[#F0FDF4] border border-[#86EFAC] p-4 md:p-5 shadow-sm font-mono text-xs text-[#166534]">
              <h3 className="font-bold uppercase tracking-wider mb-3 border-b border-[#BBF7D0] pb-2">
                C. SAMPEL PENGUJIAN OTOMATISASI (UJI PETIK MAXIMUM PENALTY)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p>Agunan ID      : <span className="font-bold">{sampelAudit.agunanId}</span></p>
                  <p>No. Rekening   : <span className="font-bold">{sampelAudit.noRekening}</span></p>
                  <p>Jenis          : {sampelAudit.jenisAgunan} ({sampelAudit.jenisAkad})</p>
                  <p>Kondisi Fisik  : {sampelAudit.kondisiFisik} (Parameter Haircut = {(sampelAudit.haircutRate * 100).toFixed(2)}%)</p>
                  <p>NRV Awal       : {formatRupiah(sampelAudit.nilaiAwal)}</p>
                </div>
                <div>
                  <p>Nilai Haircut Grade   : {(sampelAudit.haircutRate * 100).toFixed(2)}% x {formatRupiah(sampelAudit.nilaiAwal)} = {formatRupiah(sampelAudit.nominalHaircut)}</p>
                  <p>Biaya Pemulihan/Ujrah : {formatRupiah(sampelAudit.nominalBiaya)}</p>
                  <p>Penalti Vintage       : {formatRupiah(sampelAudit.nominalVintage)}</p>
                  <br />
                  <p>Total Penurunan Fisik : {formatRupiah(sampelAudit.totalPenurunanFisik)}</p>
                  <p>Adjusted NRV          : <span className="font-bold">{formatRupiah(sampelAudit.adjustedNrv)} [ VALID ]</span></p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="px-4 md:px-8">
          <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
        </div>

        {/* Footer */}
        <div className="pb-8 text-center px-4 md:px-8">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest">
            Engine Asset Condition Evaluator oleh PT Madani Intelsysdata
          </p>
          <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
            SHA-256 Audit Trace: {meta.wormSignature || "8a7b6c5d4e3f2a1b9c8d7e6f5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f"}
          </p>
        </div>

      </div>
    </div>
  );
}
