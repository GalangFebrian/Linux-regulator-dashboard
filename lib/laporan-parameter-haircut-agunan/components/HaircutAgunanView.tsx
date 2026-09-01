"use client";

import React, { useState, useMemo } from "react";
import { Filter, FileSpreadsheet } from "lucide-react";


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

export default function HaircutAgunanView({ initialData, initialSegmen, initialAgunan , initialTheme } : {  initialData: any, initialSegmen?: string, initialAgunan?: string , initialTheme?: DashboardTheme | null })  {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const [data] = useState<any[]>(initialData.data || []);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [selectedSegmen, setSelectedSegmen] = useState(initialSegmen || "ALL");
  const [selectedAgunan, setSelectedAgunan] = useState(initialAgunan || "ALL");
  const [isExporting, setIsExporting] = useState(false);

  const totalItems = data.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  const uniqueSegmenList = initialData.meta.segmenList || [];
  const uniqueAgunanList = initialData.meta.agunanList || [];

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/report/haircut-agunan?segmen=${selectedSegmen}&agunan=${selectedAgunan}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `Fixed_Report_Haircut.xlsx`;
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

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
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
              {initialData.meta.reportTitle || "LAPORAN PARAMETER HAIRCUT AGUNAN"}
            </h2>
          </div>
          
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>

        
        <div className="mx-8 mb-8 bg-[#F8F9FA] border border-slate-200 rounded p-4 flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6">

            <div className="flex flex-col gap-1 hidden md:flex">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Segmen</span>
              <select
                value={selectedSegmen}
                onChange={(e) => setSelectedSegmen(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C]"
              >
                <option value="ALL">Semua Segmen ({uniqueSegmenList.length})</option>
                {uniqueSegmenList.map((s: string) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1 hidden md:flex">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Jenis Agunan</span>
              <select
                value={selectedAgunan}
                onChange={(e) => setSelectedAgunan(e.target.value)}
                className="border border-slate-300 rounded bg-white px-4 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00966C]"
              >
                <option value="ALL">Semua Jenis Agunan ({uniqueAgunanList.length})</option>
                {uniqueAgunanList.map((a: string) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

          </div>
          <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={() => {
                const params = new URLSearchParams();
                if (selectedSegmen !== "ALL") params.set("segmen", selectedSegmen);
                if (selectedAgunan !== "ALL") params.set("agunan", selectedAgunan);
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

        {/* Table Section */}
        <div className="mx-8">
          <div className="bg-[#F8F9FA] border-l-[4px] border-[#00966C] px-4 py-2.5 mb-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              DETAIL PARAMETER HAIRCUT AGUNAN
            </h3>
          </div>

          {data.length === 0 ? (
            <div className="border-t-2 border-b-2 border-[#00966C] py-8 text-center bg-white">
              <p className="text-xs font-medium text-slate-600">Tidak ada data parameter haircut yang ditemukan.</p>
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
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Segmen Pembiayaan</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Tipe Agunan</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">FSV Disc.</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Vintage Penalty</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider text-right">Liq. Cost</th>
                      <th className="px-4 py-3 border-r border-slate-200 font-bold uppercase text-xs tracking-wider">Time-From-Appraisal</th>
                      <th className="px-4 py-3 font-bold uppercase text-xs tracking-wider">Status Otorisasi</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white">
                    {paginatedData.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-800 border-r border-slate-200">{item.segmen}</td>
                        <td className="px-4 py-3 border-r border-slate-200">{item.jenisAgunan}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 border-r border-slate-200">{item.fsvDisc.toFixed(2)}%</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 border-r border-slate-200">{item.penalty.toFixed(2)}%</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 border-r border-slate-200">{item.liqCost.toFixed(2)}%</td>
                        <td className="px-4 py-3 border-r border-slate-200">{item.timeToSale}</td>
                        <td className="px-4 py-3 font-bold text-[#00966C]">{item.statusOtorisasi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination Controls Bottom */}
                <div className="flex items-center justify-between py-4 bg-white px-4 border-t border-slate-200">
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
              </div>
            </>
          )}
        </div>

        {/* Catatan Audit */}
        <div className="mx-8 mt-4 mb-8">
          <div className="border border-blue-200 border-l-[4px] border-l-blue-600 bg-[#EFF6FF] rounded-md p-4 text-xs text-blue-800 leading-relaxed font-medium">
            <p className="font-bold text-blue-900 mb-2 uppercase tracking-wide">CATATAN AUDIT SISTEM & TATA KELOLA RISIKO:</p>
            <ol className="list-decimal pl-4 space-y-2">
              <li><strong className="text-blue-900">Validasi Otorisasi:</strong> Sistem memblokir dan mengisolasi kalkulasi LGD apabila parameter tidak memiliki nomor pengesahan (Status Otorisasi) yang diterbitkan dan disetujui oleh Komite Risiko.</li>
              <li><strong className="text-blue-900">Kepatuhan Syariah (No TVM):</strong> Tidak memproyeksikan jadwal pemulihan kas (cash recovery timeline).</li>
              <li><strong className="text-blue-900">Aturan Khusus Istishna (Unfinished Asset Penalty):</strong> Secara otomatis dieksekusi oleh sistem sebagai penambah beban FSV Discount khusus untuk fasilitas konstruksi yang mengalami default (Stage 2) dengan progres bangunan &lt; 100%.</li>
              <li><strong className="text-blue-900">Integritas Data (Immutability):</strong> Master data parameter bersifat append-only dan terkunci pada saat proses EOM. Setiap perubahan/kalibrasi haircut untuk bulan berikutnya diwajibkan melalui input record baru dengan RC-ID yang baru.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
