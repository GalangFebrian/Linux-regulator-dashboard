"use client";

import React from "react";
import { ReportUjiZeroRibaData } from "@/lib/laporan-uji-zero-riba/types/ujiZeroRiba";
import { FileSpreadsheet, Filter } from "lucide-react";
import { useRouter } from "next/navigation";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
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

export default function UjiZeroRibaView({ initialData , initialTheme }: { initialData: ReportUjiZeroRibaData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const agregasi = initialData.agregasiData;
  const sampelAudit = initialData.sampelAudit;

  const [periodeStart, setPeriodeStart] = React.useState(meta.tanggalProses || "");
  const [periodeEnd, setPeriodeEnd] = React.useState(meta.tanggalProsesEnd || "");
  const [cetakDate, setCetakDate] = React.useState(meta.tanggalCetak || "");
  const [searchRekening, setSearchRekening] = React.useState("");
  const [isSearching, setIsSearching] = React.useState(false);
  const [sampelAuditData, setSampelAuditData] = React.useState(sampelAudit);
  const router = useRouter();

  React.useEffect(() => {
    if (meta.tanggalProses) setPeriodeStart(meta.tanggalProses);
    if (meta.tanggalProsesEnd) setPeriodeEnd(meta.tanggalProsesEnd);
    if (meta.tanggalCetak) setCetakDate(meta.tanggalCetak);
  }, [meta.tanggalProses, meta.tanggalProsesEnd, meta.tanggalCetak]);

  const handleSearchRekening = async () => {
    if (!searchRekening) return;
    setIsSearching(true);
    try {
      const response = await fetch(`/api/report/laporan-uji-zero-riba/search?noRekening=${searchRekening}&periodeStart=${periodeStart}&periodeEnd=${periodeEnd}`);
      if (response.ok) {
        const data = await response.json();
        setSampelAuditData(data);
      } else {
        alert("Data tidak ditemukan");
      }
    } catch (error) {
      console.error("Search error:", error);
      alert("Terjadi kesalahan saat mencari data.");
    } finally {
      setIsSearching(false);
    }
  };

  const [isExporting, setIsExporting] = React.useState(false);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      let fetchUrl = `/api/report/laporan-uji-zero-riba?periodeStart=${periodeStart}&periodeEnd=${periodeEnd}&cetakDate=${cetakDate}`;
      if (searchRekening) {
        fetchUrl += `&noRekening=${searchRekening}`;
      }
      const response = await fetch(fetchUrl);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      const disposition = response.headers.get("Content-Disposition");
      let filename = `LAPORAN UJI VERIFIKASI BASIS BEBAS RIBA (ZERO-RIBA BASELINE VERIFICATION)_${cetakDate || new Date().toISOString().split('T')[0]}.xlsx`;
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
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
      alert("Terjadi kesalahan saat mengunduh Excel.");
    } finally {
      setIsExporting(false);
    }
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
              LAPORAN UJI VERIFIKASI BASIS BEBAS RIBA (ZERO-RIBA BASELINE VERIFICATION)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)
            </h3>
          </div>

          
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>


        <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 p-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 w-full">
            <div className="flex flex-wrap items-start gap-4 xl:gap-6">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Posisi Data</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={periodeStart}
                    onChange={(e) => setPeriodeStart(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A] w-[130px]"
                  />
                  <span className="text-xs font-bold text-slate-500">s/d</span>
                  <input
                    type="date"
                    value={periodeEnd}
                    onChange={(e) => setPeriodeEnd(e.target.value)}
                    className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A] w-[130px]"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
                <input
                  type="date"
                  value={cetakDate}
                  onChange={(e) => setCetakDate(e.target.value)}
                  className="border border-slate-300 rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm focus:outline-none focus:border-[#00875A] w-[130px]"
                />
              </div>

              <div className="flex flex-col gap-1 hidden md:flex">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Pengujian</span>
                <div className="bg-white border border-slate-200 px-3 py-1.5 text-[10px] md:text-xs font-bold text-slate-700 shadow-sm whitespace-nowrap h-[30px] flex items-center">
                  {meta.targetPengujian}
                </div>
              </div>

              <div className="flex flex-col gap-1 hidden lg:flex">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validator Sistem</span>
                <div className="bg-white border border-slate-200 px-3 py-1.5 text-[10px] md:text-xs font-bold text-green-700 shadow-sm whitespace-nowrap h-[30px] flex items-center">
                  {meta.validatorSistem}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
            <button
              style={{ backgroundColor: theme?.color_btn_fltr_reprt || "#059669", color: "#ffffff" }}
              onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  if (periodeStart) params.set("periodeStart", periodeStart);
                  if (periodeEnd) params.set("periodeEnd", periodeEnd);
                  if (cetakDate) params.set("cetakDate", cetakDate);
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
              className={`hover:opacity-90 transition-opacity ${isExporting ? 'bg-slate-400' : ''}  px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-2 w-full md:w-auto`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              {isExporting ? "Mengunduh..." : "Download Excel"}
            </button>
          </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. AGREGASI UJI KEMURNIAN BASIS EKSPOSUR (MACRO SHARIA TRACEABILITY)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="pb-4 border-b border-dashed border-slate-300">
                <span className="text-slate-500">Total Fasilitas Diverifikasi</span>
                <span className="font-bold text-slate-800 ml-4">{agregasi?.totalFasilitasDiverifikasi.toLocaleString('id-ID')} Rekening</span>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">[1] Angka Masukan Engine LGD/ECL</h4>
                <div className="bg-slate-50 p-3 rounded border border-slate-200 flex flex-col md:flex-row justify-between">
                  <span className="text-slate-600">- Total Ultimate EAD Input</span>
                  <span className="font-bold text-slate-800">{formatCurrency(agregasi?.angkaMasukanEngine.totalUltimateEadInput || 0)}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-3">[2] Rekonstruksi Ulang Halal Lineage (Audit Engine)</h4>
                <div className="space-y-2 bg-slate-50 p-4 border border-slate-200 rounded">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>(+) Gross Piutang Kotor CBS</span>
                    <span className="font-bold text-blue-700">{formatCurrency(agregasi?.rekonstruksiUlang.grossPiutangKotorCbs || 0)}</span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>(-) Unearned Margin (Proyeksi 1)</span>
                    <span className="font-bold text-red-600">{formatCurrency(agregasi?.rekonstruksiUlang.unearnedMarginRejected || 0)} <span className="text-[10px] text-slate-500">(Reject)</span></span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>(-) Margin Suspense (Proyeksi 2)</span>
                    <span className="font-bold text-red-600">{formatCurrency(agregasi?.rekonstruksiUlang.marginSuspenseRejected || 0)} <span className="text-[10px] text-slate-500">(Reject)</span></span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>(+) CCF Off-Balance Steril</span>
                    <span className="font-bold text-blue-700">{formatCurrency(agregasi?.rekonstruksiUlang.ccfOffBalanceSteril || 0)}</span>
                  </div>
                  <div className="border-t border-slate-300 my-2"></div>
                  <div className="flex flex-col md:flex-row justify-between font-bold text-slate-800 pt-1">
                    <span>- Total Recalculated Halal Baseline</span>
                    <span>{formatCurrency(agregasi?.rekonstruksiUlang.totalRecalculatedHalalBaseline || 0)}</span>
                  </div>
                </div>
              </div>

              <div className={`mt-6 flex flex-col md:flex-row justify-between items-center p-4 rounded border-l-4 shadow-sm border ${agregasi?.statusVariance === 'HARAM' ? 'bg-red-50 text-slate-800 border-l-red-600 border-red-200' : 'bg-green-50 text-slate-800 border-l-green-600 border-green-200'}`}>
                <span className="font-bold uppercase tracking-wider">[3] SELISIH KONTAMINASI RIBA (VARIANCE)</span>
                <span className={`font-black flex items-center gap-2 mt-2 md:mt-0 text-lg ${agregasi?.statusVariance === 'HARAM' ? 'text-red-700' : 'text-green-700'}`}>
                  {formatCurrency(agregasi?.selisihKontaminasiRiba || 0)}
                  <span className={`px-2 py-0.5 rounded border text-xs ${agregasi?.statusVariance === 'HARAM' ? 'bg-red-100 border-red-300' : 'bg-green-100 border-green-300'}`}>
                    ({agregasi?.statusVariance || 'HALAL'})
                  </span>
                </span>
              </div>

            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (ZERO-RIBA LINEAGE VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="mb-6 border-b border-slate-200 pb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-sm text-slate-600 mb-2">
                      Cari No. Rekening
                    </label>
                    <div className="flex flex-col md:flex-row gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="Masukkan Nomor Rekening..."
                        value={searchRekening}
                        onChange={(e) => setSearchRekening(e.target.value)}
                        className="border border-slate-300 rounded px-3 py-2 text-sm w-full md:w-80 shadow-sm focus:outline-none focus:border-[#00875A]"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSearchRekening();
                        }}
                      />
                      <button
                        onClick={handleSearchRekening}
                        disabled={isSearching}
                        className="bg-[#059669] text-white hover:bg-[#006e4a]  px-4 py-2 rounded font-bold text-sm transition-colors shadow-sm disabled:bg-slate-400"
                      >
                        {isSearching ? "Mencari..." : "Cari"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-dashed border-slate-300">
                <div className="space-y-2">
                  <div className="flex flex-col">
                    <span className="text-slate-500">No. Rekening</span>
                    <span className="font-bold text-slate-800">{sampelAuditData?.noRekening}</span>
                  </div>
                  <div className="flex flex-col mt-2">
                    <span className="text-slate-500">Segmen</span>
                    <span className="font-bold text-slate-800">{sampelAuditData?.sektorRiil}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">1. Nilai Terpakai di Engine CKPN (Input Uji):</h4>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                    <span>- Ultimate EAD Amount di Modul CKPN</span>
                    <span className="font-bold">{formatCurrency(sampelAuditData?.nilaiTerpakai?.ultimateEadAmount || 0)}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">2. Penelusuran Mundur (Trace-Back Lineage):</h4>
                  <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Piutang Tercatat di Staging CBS</span>
                      <span className="font-bold">{formatCurrency(sampelAuditData?.penelusuranMundur?.piutangTercatatCbs || 0)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Nilai Margin Masa Depan (Unearned)</span>
                      <span className="font-bold text-red-600">{formatCurrency(sampelAuditData?.penelusuranMundur?.nilaiMarginMasaDepan || 0)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Pemotongan Matematis Engine Netting</span>
                      <span className="font-bold">{sampelAuditData?.penelusuranMundur?.keteranganPemotongan}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="font-bold text-slate-800">- Hasil Rekonstruksi Audit Sistem</span>
                      <span className="font-bold text-blue-700">{formatCurrency(sampelAuditData?.penelusuranMundur?.hasilRekonstruksiAudit || 0)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">3. Kesimpulan Verifikasi:</h4>
                  <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">
                    <div className="flex justify-between">
                      <span>- Selisih (Variance)</span>
                      <span className="font-bold text-green-700">{formatCurrency(sampelAuditData?.kesimpulanVerifikasi?.selisihVariance || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span>- Status Tagging DPS</span>
                      <span className="font-bold text-green-800 bg-green-100 border border-green-300 px-2 py-1 rounded text-xs">{sampelAuditData?.kesimpulanVerifikasi?.statusTagging}</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-blue-600">
            <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2">
              *Pernyataan Resmi Dewan Pengawas Syariah & KAP:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {initialData.pernyataanResmi}
            </p>
          </div>
        </div>

        <div className="px-4 md:px-8">
          <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
        </div>

        {/* Footer */}
        <div className="pb-8 text-center px-4 md:px-8">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest mb-1">
            Arsitektur Sistem Pencadangan Syariah (WORM Compliant) - PT Madani Intelsysdata
          </p>
          <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
            Master Digital WORM Signature: {meta.wormSignature}
          </p>
        </div>

      </div>
    </div>
  );
}
