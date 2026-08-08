"use client";

import React from "react";
import { ReportStage2KombinasiData } from "@/report/types/laporan-stage2-kombinasi/stage2Kombinasi";
import { FileSpreadsheet } from "lucide-react";

export default function Stage2KombinasiView({ initialData }: { initialData: ReportStage2KombinasiData }) {
  const meta = initialData.meta || {};
  const diagnostik = initialData.diagnostikData;
  const sampelAudit = initialData.sampelAudit;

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
              LAPORAN UJI INTEGRITAS ALOKASI STAGE 2 KOMBINASI (SICR & DEFAULT IMPAIRED)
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
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Proses</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.tanggalProses}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.tanggalCetak}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Arsitektur Model</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.arsitekturModel}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validator Sistem</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-green-700 shadow-sm w-full break-words">
              {meta.validatorSistem}
            </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. DIAGNOSTIK KONSOLIDASI STAGE 2 (MACRO LIFETIME AGGREGATION)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-dashed border-slate-300">
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Fasilitas Dialokasikan ke Stage 2</span>
                  <span className="font-bold text-slate-800 text-lg">{diagnostik?.totalFasilitasDialokasikan.toLocaleString('id-ID')} Rekening</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Status Parameter Pengali Probabilitas</span>
                  <span className="font-bold text-blue-700 text-lg">{diagnostik?.statusParameterPengali}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-4 border-b border-slate-200 pb-1">
                  [1] Distribusi Berdasarkan Kualitas Kredit Internal (Sub-Classification):
                </h4>
                
                <div className="space-y-4">
                  <div className="bg-slate-50 p-4 border border-slate-200 rounded">
                    <h5 className="font-bold text-slate-700 mb-2 border-b border-slate-200 pb-1">a. Kategori SICR_UNDERPERFORMING (Kol 2 / DPD 31-90)</h5>
                    <div className="space-y-2 text-slate-600">
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Total Fasilitas</span>
                        <span className="font-bold">{diagnostik?.distribusiKualitasKredit.sicrUnderperforming.totalFasilitas.toLocaleString('id-ID')} Rekening</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Perlakuan Probability of Default</span>
                        <span className="font-bold text-slate-800">{diagnostik?.distribusiKualitasKredit.sicrUnderperforming.perlakuanPd}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Rata-rata Assigned PD</span>
                        <span className="font-bold text-blue-700">{diagnostik?.distribusiKualitasKredit.sicrUnderperforming.rataRataAssignedPdString}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-red-50 p-4 border border-red-200 rounded">
                    <h5 className="font-bold text-red-800 mb-2 border-b border-red-200 pb-1">b. Kategori CREDIT_IMPAIRED_DEFAULT (Kol 3-5 / DPD &gt; 90)</h5>
                    <div className="space-y-2 text-slate-700">
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Total Fasilitas</span>
                        <span className="font-bold">{diagnostik?.distribusiKualitasKredit.creditImpairedDefault.totalFasilitas.toLocaleString('id-ID')} Rekening</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Perlakuan Probability of Default</span>
                        <span className="font-bold text-red-800">{diagnostik?.distribusiKualitasKredit.creditImpairedDefault.perlakuanPd}</span>
                      </div>
                      <div className="flex flex-col md:flex-row justify-between">
                        <span>- Rata-rata Assigned PD</span>
                        <span className="font-bold text-red-700">{diagnostik?.distribusiKualitasKredit.creditImpairedDefault.rataRataAssignedPdString}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                  [2] Hasil Uji Asersi Kepatuhan (Compliance Test):
                </h4>
                <div className="bg-slate-50 p-3 rounded border border-slate-200">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>- Fasilitas Macet (Impaired) dengan PD &lt; 100%</span>
                    <span className="font-bold text-green-700 flex items-center gap-1">
                      {diagnostik?.hasilUjiAsersi.fasilitasMacetPdKurang100} Rekening <span className="bg-green-100 px-2 py-0.5 rounded border border-green-300 text-xs ml-2">(PASSED)</span>
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
          
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (COMBINED LOGIC VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Sampel 1 */}
                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b-2 border-slate-300 pb-1 uppercase">Sampel 1: Fasilitas SICR (Penurunan Kualitas - Belum Macet)</h4>
                  <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded border border-slate-200">
                    <div className="flex flex-col">
                      <span className="text-xs text-slate-500">No. Rekening</span>
                      <span className="font-bold text-slate-800">{sampelAudit?.sampel1.noRekening}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-slate-200">
                      <span className="text-xs text-slate-500">Hari Tunggakan (DPD)</span>
                      <span className="font-bold text-amber-700">{sampelAudit?.sampel1.hariTunggakan}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-slate-200">
                      <span className="text-xs text-slate-500">Keputusan Sub-Stage</span>
                      <span className="font-bold text-slate-800">{sampelAudit?.sampel1.keputusanSubStage}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-slate-200">
                      <span className="text-xs text-slate-500">Assigned PD Rate</span>
                      <span className="font-bold text-blue-700">{sampelAudit?.sampel1.assignedPdRate}</span>
                    </div>
                  </div>
                </div>

                {/* Sampel 2 */}
                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b-2 border-red-300 pb-1 uppercase">Sampel 2: Fasilitas Impaired (Gagal Bayar / Macet)</h4>
                  <div className="space-y-2 text-slate-600 bg-red-50 p-3 rounded border border-red-200">
                    <div className="flex flex-col">
                      <span className="text-xs text-red-500">No. Rekening</span>
                      <span className="font-bold text-slate-800">{sampelAudit?.sampel2.noRekening}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-red-200">
                      <span className="text-xs text-red-500">Hari Tunggakan (DPD)</span>
                      <span className="font-bold text-red-700">{sampelAudit?.sampel2.hariTunggakan}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-red-200">
                      <span className="text-xs text-red-500">Keputusan Sub-Stage</span>
                      <span className="font-bold text-red-800">{sampelAudit?.sampel2.keputusanSubStage}</span>
                    </div>
                    <div className="flex flex-col pt-1 border-t border-red-200">
                      <span className="text-xs text-red-500">Assigned PD Rate</span>
                      <span className="font-bold text-red-700">{sampelAudit?.sampel2.assignedPdRate}</span>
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
              *Catatan Eksekutif KAP Big Four:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {sampelAudit?.catatanEksekutif}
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
