"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ReportOtomasiTriggerData } from "@/lib/laporan-otomasi-trigger-inspeksi/types/otomasiTrigger";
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

export default function OtomasiTriggerView({ initialData, initialTheme }: { initialData: ReportOtomasiTriggerData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const router = useRouter();
  const searchParams = useSearchParams();

  const meta = initialData.meta || {};
  const data = initialData.data || [];

  const [startDate, setStartDate] = React.useState(meta.startDate || "2025-12-31");
  const [endDate, setEndDate] = React.useState(meta.endDate || "2025-12-31");
  const [printDate, setPrintDate] = React.useState(() => {
    const today = new Date();
    const tzOffset = today.getTimezoneOffset() * 60000;
    return (new Date(today.getTime() - tzOffset)).toISOString().split('T')[0];
  });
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

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/report/laporan-otomasi-trigger-inspeksi?periodeStart=${startDate}&periodeEnd=${endDate}&printDate=${printDate}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `Laporan_Otomasi_Trigger_Inspeksi.xlsx`;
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
              LAPORAN OTOMASI TRIGGER INSPEKSI FISIK (ASSET CONDITION)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL LGD - SEKTOR RIIL & SYARIAH COMPLIANCE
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
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mekanisme Trigger</span>
                <div className="bg-white border border-slate-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-slate-700 shadow-sm whitespace-nowrap">
                  {meta.mekanismeTrigger || "Automatic Event-Driven EOD Batch (NPF Kol 3-5)"}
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
              A. RINGKASAN TIKET INSPEKSI LAPANGAN YANG DIBENTUK (NEW DEFAULT TICKETS)
            </h3>
            <div className="bg-white border border-slate-200 p-4 grid grid-cols-1 gap-3 font-mono text-xs md:text-sm text-slate-700">
              <div className="flex flex-col sm:flex-row sm:justify-between border-b border-dashed border-slate-200 pb-2 gap-1 sm:gap-4">
                <span>Total Rekening Masuk Status NPF</span>
                <span className="font-bold text-left sm:text-right">{meta.totalRekeningNpf ?? 0} Rekening</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between border-b border-dashed border-slate-200 pb-2 gap-1 sm:gap-4">
                <span>Total Tiket Inspeksi (OTS) Berhasil Dibuat</span>
                <span className="font-bold text-left sm:text-right">{meta.totalTiketOts ?? 0} Tiket Terdistribusi</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between pb-2 gap-1 sm:gap-4">
                <span>Batas Waktu SLA Pengerjaan Lapangan (1 Bulan)</span>
                <span className="font-bold text-left sm:text-right">{meta.batasWaktuSla || "-"}</span>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. STRATIFIKASI BERDASARKAN JENIS AKAD PEMBIAYAAN
            </h3>
            <div className="overflow-x-auto border border-slate-200 w-full rounded">
              <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Jenis Akad Pembiayaan</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Jumlah Tiket Baru</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-center">Status Penugasan</th>
                    <th className="px-3 py-3 md:px-4 md:py-2 font-bold uppercase text-xs tracking-wider text-center">Target SLA</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {data.length > 0 ? (
                    data.map((item, idx) => (
                      <tr key={idx} className="border-b text-slate-800 border-slate-200 hover:bg-slate-50">
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 whitespace-nowrap">{item.jenisAkad}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center font-bold">{item.jumlahTiketBaru}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center">
                          <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-[10px] md:text-xs font-bold whitespace-nowrap">{item.statusPenugasan}</span>
                        </td>
                        <td className="px-3 py-2 md:px-4 md:py-2 text-center whitespace-nowrap">{item.targetSla}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-4 text-center text-slate-500 italic">Data tidak tersedia</td>
                    </tr>
                  )}
                  {/* Total Row */}
                  <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200">TOTAL</td>
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center">
                      {data.reduce((acc, curr) => acc + curr.jumlahTiketBaru, 0) || meta.totalTiketOts || 0}
                    </td>
                    <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200"></td>
                    <td className="px-3 py-2 md:px-4 md:py-2"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FFF9E6] border border-[#FDE047] p-4 md:p-5 shadow-sm">
            <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-3 border-b border-amber-200 pb-2">
              C. PERNYATAAN KEPATUHAN TATA KELOLA (GOVERNANCE STATEMENT)
            </h3>
            <ol className="list-decimal pl-5 space-y-3 text-xs text-amber-900 leading-relaxed font-medium">
              <li>
                Sistem secara otomatis mengunci dan menerbitkan perintah peninjauan fisik tanpa campur tangan manual,
                menutup risiko <span className="font-bold underline decoration-amber-400 decoration-2">&quot;data-hiding&quot;</span> atau penundaan pelaporan pembiayaan bermasalah oleh Cabang.
              </li>
              <li>
                Setiap tiket mewajibkan petugas lapangan mengunggah kondisi fisik riil untuk dikaitkan dengan penyesuaian nilai pemulihan
                <span className="font-bold"> (Asset Condition Penalty)</span> sesuai prinsip kehati-hatian syariah.
              </li>
            </ol>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
        </div>

        {/* Footer */}
        <div className="pb-8 text-center px-4 md:px-8">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest">
            Sistem Manajemen Risiko Terintegrasi oleh PT Madani Intelsysdata
          </p>
          <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
            WORM Audit Signature: {meta.wormSignature || "4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f"}
          </p>
        </div>

      </div>
    </div>
  );
}
