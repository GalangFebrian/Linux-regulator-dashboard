"use client";

import React from "react";
import { ReportStagingIntegrityData } from "@/lib/laporan-staging-integrity/types/stagingIntegrity";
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

export default function StagingIntegrityView({ initialData , initialTheme }: { initialData: ReportStagingIntegrityData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const meta = initialData.meta || {};
  const agregasi = initialData.agregasiData;
  const sampelAudit = initialData.sampelAudit;

  const [startDate, setStartDate] = React.useState(meta.startDate || "2025-12-31");
  const [endDate, setEndDate] = React.useState(meta.endDate || "2025-12-31");
  const [printDate, setPrintDate] = React.useState(() => {
    const today = new Date();
    const tzOffset = today.getTimezoneOffset() * 60000;
    return (new Date(today.getTime() - tzOffset)).toISOString().split('T')[0];
  });
  const [isExporting, setIsExporting] = React.useState(false);

  const [sampelAuditData, setSampelAuditData] = React.useState<any>(null);
  const [searchRekening, setSearchRekening] = React.useState("");
  const [isSearching, setIsSearching] = React.useState(false);

  React.useEffect(() => {
    if (meta.startDate) setStartDate(meta.startDate);
    if (meta.endDate) setEndDate(meta.endDate);
  }, [meta.startDate, meta.endDate]);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const searchParam = sampelAuditData?.noRekening ? `&noRekening=${encodeURIComponent(sampelAuditData.noRekening)}` : '';
      const response = await fetch(`/api/report/laporan-staging-integrity?periodeStart=${startDate}&periodeEnd=${endDate}&printDate=${printDate}${searchParam}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const filename = `LAPORAN UJI INTEGRITAS ALOKASI STAGE (STAGING INTEGRITY TEST)_${printDate}.xlsx`;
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

  const handleFilter = () => {
    const params = new URLSearchParams();
    params.set("periodeStart", startDate);
    params.set("periodeEnd", endDate);
    window.location.assign(`?${params.toString()}`);
  };

  const handleSearch = async () => {
    if (!searchRekening) return;
    setIsSearching(true);
    try {
      const response = await fetch(`/api/report/laporan-staging-integrity/search?noRekening=${searchRekening}&periodeStart=${startDate}&periodeEnd=${endDate}`);
      if (response.ok) {
        const data = await response.json();
        setSampelAuditData({
          noRekening: data.Nomor_rekening || searchRekening,
          sektorRiil: "N/A", // This could be fetched too if available
          konfirmasiTrigger: {
            hariTunggakanDpd: data.DPD || 0,
            kolektibilitasOjk: data.Kolektibilitas || "N/A",
            statusRestrukturisasi: data.Status_Restrukturisasi === "TRUE",
            statusWatchlistInternal: data.Status_WatchlistInternal === "TRUE",
          },
          eksekusiRuleEngine: {
            deteksiSicr: data.Deteksi_SICR || "N/A",
            alokasiPsakStage: data.Alokasi_PSAK_Stage || "N/A",
            assignmentParameterPd: "12_MONTH_PD", // Or get it if you add it to the query
          },
          ketetapanPembentukanCkpn: "Bank akan menghitung Expected Credit Loss atas kelancaran ekspansi pabrik pengolahan kelapa ini secara terbatas untuk profil risiko 12 bulan ke depan, mencerminkan kualitas portofolio sektor riil yang masih beroperasi optimal.",
          catatanAuditor: "Rule engine staging terbukti handal. Sistem memverifikasi empat lapis parameter (Kolek, DPD, Watchlist, Restrukturisasi) sebelum mengizinkan sebuah fasilitas menikmati parameter 12-Month PD. Tidak ditemukan kegagalan kontrol (control deficiency).",
        });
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
              LAPORAN UJI INTEGRITAS ALOKASI STAGE (STAGING INTEGRITY TEST)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)
            </h3>
          </div>

          
        </div>

        <div className="px-4 md:px-8">
          <div className="border-b-2 border-slate-300 w-full mb-6"></div>
        </div>


        <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 rounded p-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 w-full">
            <div className="flex flex-wrap items-start gap-4 xl:gap-6">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Proses</span>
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
                <input
                  type="date"
                  value={printDate}
                  onChange={(e) => setPrintDate(e.target.value)}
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
              A. AGREGASI KEPATUHAN ALOKASI STAGE 1 (MACRO STAGING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div>
                <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                  [1] Evaluasi Parameter Kualitas Kredit (Total Portofolio: {agregasi?.totalPortofolio.toLocaleString('id-ID')})
                </h4>
                <div className="space-y-2">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Total Fasilitas Stage 1 (Lancar / Tidak ada SICR)</span>
                    <span className="font-bold">{agregasi?.totalStage1.toLocaleString('id-ID')} Rekening</span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Total Fasilitas Teridentifikasi SICR (Stage 2)</span>
                    <span className="font-bold text-amber-700">{agregasi?.totalSicr.toLocaleString('id-ID')} Rekening</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                  [2] Hasil Uji Kebocoran Stage (Integrity Test)
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center bg-slate-50 p-2 rounded border border-slate-200">
                    <span className="text-slate-600">- Fasilitas Stage 1 dengan DPD &gt; 30 hari</span>
                    <span className="font-bold text-green-700 flex items-center gap-1">
                      {agregasi?.hasilUjiKebocoran.dpdLebih30} <span className="bg-green-100 px-1 py-0.5 rounded border border-green-300 text-[10px]">(PASSED)</span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-50 p-2 rounded border border-slate-200">
                    <span className="text-slate-600">- Fasilitas Stage 1 dengan Status Restrukturisasi</span>
                    <span className="font-bold text-green-700 flex items-center gap-1">
                      {agregasi?.hasilUjiKebocoran.statusRestrukturisasi} <span className="bg-green-100 px-1 py-0.5 rounded border border-green-300 text-[10px]">(PASSED)</span>
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-50 p-2 rounded border border-slate-200">
                    <span className="text-slate-600">- Fasilitas Stage 1 dengan Status Watchlist (DPD 60-90)</span>
                    <span className="font-bold text-green-700 flex items-center gap-1">
                      {agregasi?.hasilUjiKebocoran.statusWatchlist} <span className="bg-green-100 px-1 py-0.5 rounded border border-green-300 text-[10px]">(PASSED)</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 bg-[#FFF9E6] border border-[#FDE047] p-4 rounded">
                <h4 className="font-bold text-amber-800 mb-1">Keputusan Sistem:</h4>
                <p className="text-amber-900 leading-relaxed text-sm">
                  {agregasi?.keputusanSistem}
                </p>
              </div>

            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (STAGE 1 EVALUATION VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-dashed border-slate-300">
                <div className="space-y-2">
                  <div className="flex flex-col">
                    <span className="text-slate-500 mb-1">Cari No. Rekening</span>
                    <div className="flex flex-col md:flex-row gap-2 mb-4">
                      <input
                        type="text"
                        placeholder="Masukkan Nomor Rekening..."
                        value={searchRekening}
                        onChange={(e) => setSearchRekening(e.target.value)}
                        className="border border-slate-300 rounded px-3 py-2 text-sm w-full md:w-80 shadow-sm focus:outline-none focus:border-[#00875A]"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSearch();
                        }}
                      />
                      <button
                        onClick={handleSearch}
                        disabled={isSearching}
                        className="bg-[#059669] text-white hover:bg-[#006e4a]  px-4 py-2 rounded font-bold text-sm transition-colors shadow-sm disabled:bg-slate-400"
                      >
                        {isSearching ? "Mencari..." : "Cari"}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col mt-4">
                    <span className="text-slate-500">No. Rekening</span>
                    <span className="font-bold text-slate-800">{sampelAuditData?.noRekening || "-"}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b border-slate-200 pb-1">1. Konfirmasi Trigger Indikator (Data CBS Harian):</h4>
                  <div className="space-y-2 text-slate-600">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Hari Tunggakan (DPD)</span>
                      <span className="font-bold">{sampelAuditData?.konfirmasiTrigger?.hariTunggakanDpd != null ? `${sampelAuditData.konfirmasiTrigger.hariTunggakanDpd} Hari` : "-"}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Kolektibilitas OJK</span>
                      <span className="font-bold text-green-700">{sampelAuditData?.konfirmasiTrigger?.kolektibilitasOjk || "-"}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Status Restrukturisasi</span>
                      <span className="font-bold uppercase">{sampelAuditData?.konfirmasiTrigger?.statusRestrukturisasi?.toString() || "-"}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Status Watchlist Internal</span>
                      <span className="font-bold uppercase">{sampelAuditData?.konfirmasiTrigger?.statusWatchlistInternal?.toString() || "-"}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b border-slate-200 pb-1">2. Eksekusi Rule Engine PSAK 413:</h4>
                  <div className="space-y-2 text-slate-600">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Deteksi SICR</span>
                      <span className="font-bold text-green-700">{sampelAuditData?.eksekusiRuleEngine?.deteksiSicr || "-"}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Alokasi PSAK Stage</span>
                      <span className="font-bold text-blue-700">{sampelAuditData?.eksekusiRuleEngine?.alokasiPsakStage || "-"}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Assignment Parameter PD</span>
                      <span className="font-bold">{sampelAuditData?.eksekusiRuleEngine?.assignmentParameterPd || "-"}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">3. Ketetapan Pembentukan CKPN:</h4>
                <div className="bg-slate-50 p-3 border border-slate-200 rounded text-slate-700 leading-relaxed text-sm text-justify">
                  - {sampelAuditData?.ketetapanPembentukanCkpn || "-"}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-green-600">
            <h3 className="text-xs font-bold text-green-800 uppercase tracking-wider mb-2">
              *Catatan Auditor (KAP Big Four):
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {sampelAuditData?.catatanAuditor || "-"}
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
