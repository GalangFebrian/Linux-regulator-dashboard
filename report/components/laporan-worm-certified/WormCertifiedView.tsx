"use client";

import React from "react";
import { ReportWormCertifiedData } from "@/report/types/laporan-worm-certified/wormCertified";
import { FileSpreadsheet, Lock } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export default function WormCertifiedView({ initialData }: { initialData: ReportWormCertifiedData }) {
  const meta = initialData.meta || {};
  const metrik = initialData.metrikData;

  const handleExportExcel = async () => {
    alert("Export feature would be integrated here.");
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
              WORM CERTIFIED REPORT (DATA FREEZE)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)
            </h3>
          </div>
          
          <div className="md:absolute md:top-8 md:right-8 mt-4 md:mt-0">
            <button
              onClick={handleExportExcel}
              className="bg-[#00875A] hover:bg-[#006e4a] text-white px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-2 w-full md:w-auto"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Download Excel
            </button>
          </div>
        </div>
        
        <div className="px-4 md:px-8">
          <div className="border-b-[4px] border-double border-slate-300 w-full mb-6"></div>
        </div>

        {/* Metadata/Filter Box */}
        <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cut-off EOD</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.tanggalCutOffEod}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal & Waktu Sertifikasi</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.tanggalSertifikasi}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tujuan Publikasi</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.tujuanPublikasi}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Sistem Generator</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.sistemGenerator}
            </div>
          </div>
        </div>

        {/* Certificate Box */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="border-2 border-[#00875A] p-6 bg-[#f2f9f5] rounded-lg shadow-sm text-center">
            <div className="flex justify-center mb-3">
              <Lock className="w-8 h-8 text-[#00875A]" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-[#00875A] uppercase tracking-wider mb-4">
              Master Aggregation Seal
            </h2>
            <p className="text-sm md:text-base text-slate-700 mb-6 max-w-4xl mx-auto">
              Dokumen ini merupakan sertifikasi pembekuan data (Data Freeze). Nilai agregasi di bawah ini bersifat <strong className="text-slate-900">Immutable (Tidak Dapat Diubah)</strong> dan telah diverifikasi bebas dari unsur Margin Fiktif (Riba).
            </p>

            <div className="bg-white border border-slate-300 rounded overflow-hidden max-w-4xl mx-auto text-left mb-8">
              <div className="bg-[#00875A] text-white flex justify-between p-3 font-bold text-sm md:text-base">
                <span>Deskripsi Metrik Portofolio Makro</span>
                <span>Nilai Terkunci (Locked Value)</span>
              </div>
              <div className="flex justify-between p-4 border-b border-slate-200 text-sm md:text-base">
                <span className="text-slate-700">Total Fasilitas Pembiayaan Terproses</span>
                <span className="font-bold text-slate-900">{metrik?.totalFasilitasPembiayaan.toLocaleString('id-ID')} Rekening</span>
              </div>
              <div className="flex justify-between p-4 border-b border-slate-200 bg-slate-50 text-sm md:text-base">
                <span className="text-slate-700">Total Ultimate EAD (Basis Eksposur Halal)</span>
                <span className="font-bold text-slate-900">{formatCurrency(metrik?.totalUltimateEad || 0)}</span>
              </div>
              <div className="flex flex-col md:flex-row justify-between p-4 items-center gap-2">
                <span className="font-bold text-[#b30000] text-sm md:text-base uppercase">Total CKPN (Expected Credit Loss) Final</span>
                <span className="font-bold text-[#b30000] text-lg md:text-xl">{formatCurrency(metrik?.totalCkpnFinal || 0)}</span>
              </div>
            </div>

            <div className="max-w-4xl mx-auto mt-8">
              <h3 className="font-bold text-slate-800 text-sm md:text-base mb-2 uppercase tracking-wide">DIGITAL WORM HASH SIGNATURE (SHA-256)</h3>
              <div className="font-mono text-sm md:text-base bg-[#e8e8e8] p-4 font-bold text-[#b30000] border border-dashed border-slate-400 break-all tracking-widest rounded shadow-inner">
                {meta.wormHash}
              </div>
            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#fff8e1] border-l-4 border-l-[#ffc107] border border-[#ffecb3] p-5 shadow-sm rounded-r">
            <strong className="text-sm md:text-base text-amber-900 block mb-3 uppercase tracking-wider">ATURAN VERIFIKASI (AUDIT RULE):</strong>
            <p className="text-slate-800 text-sm leading-relaxed mb-3">
              Auditor independen dapat merekonstruksi dan memverifikasi keaslian <em>Hash Signature</em> ini dengan melakukan hashing SHA-256 terhadap string gabungan berikut:
            </p>
            <div className="bg-white border border-amber-200 p-3 mb-3 font-mono text-xs md:text-sm font-bold text-amber-900 rounded break-words shadow-sm">
              WORM-CERT-[TGL]-[TOTAL_FAS]-[TOTAL_EAD]-[TOTAL_CKPN]-SYARIAH-LOCK
            </div>
            <p className="text-slate-800 text-sm leading-relaxed">
              Jika hash yang dihasilkan oleh sistem pengujian Auditor berbeda dengan Hash Signature di atas, maka dapat dipastikan telah terjadi insiden <strong className="text-red-700">Data Tampering</strong> (Manipulasi Database) pasca eksekusi EOD.
            </p>
          </div>
        </div>

        <div className="px-4 md:px-8 mt-12 mb-8">
          <div className="border-t border-slate-300 w-full pt-6 text-center">
            <span className="font-bold text-[#00875A] text-lg md:text-xl tracking-[0.2em]">
              [ WORM SECURED - IMMUTABLE RECORD ]
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
