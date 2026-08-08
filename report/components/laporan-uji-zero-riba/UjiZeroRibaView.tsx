"use client";

import React from "react";
import { ReportUjiZeroRibaData } from "@/report/types/laporan-uji-zero-riba/ujiZeroRiba";
import { FileSpreadsheet } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export default function UjiZeroRibaView({ initialData }: { initialData: ReportUjiZeroRibaData }) {
  const meta = initialData.meta || {};
  const agregasi = initialData.agregasiData;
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
              LAPORAN UJI VERIFIKASI BASIS BEBAS RIBA (ZERO-RIBA BASELINE VERIFICATION)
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
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Pengujian</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.targetPengujian}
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

              <div className="mt-6 flex flex-col md:flex-row justify-between items-center bg-green-50 text-slate-800 p-4 rounded border-l-4 border-l-green-600 shadow-sm border border-green-200">
                <span className="font-bold uppercase tracking-wider">[3] SELISIH KONTAMINASI RIBA (VARIANCE)</span>
                <span className="font-black text-green-700 flex items-center gap-2 mt-2 md:mt-0 text-lg">
                  {formatCurrency(agregasi?.selisihKontaminasiRiba || 0)}
                  <span className="bg-green-100 px-2 py-0.5 rounded border border-green-300 text-xs">(HALAL)</span>
                </span>
              </div>

            </div>
          </div>
          
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (ZERO-RIBA LINEAGE VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-dashed border-slate-300">
                <div className="space-y-2">
                  <div className="flex flex-col">
                    <span className="text-slate-500">No. Rekening</span>
                    <span className="font-bold text-slate-800">{sampelAudit?.noRekening}</span>
                  </div>
                  <div className="flex flex-col mt-2">
                    <span className="text-slate-500">Sektor Riil</span>
                    <span className="font-bold text-slate-800">{sampelAudit?.sektorRiil}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">1. Nilai Terpakai di Engine CKPN (Input Uji):</h4>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                    <span>- Ultimate EAD Amount di Modul CKPN</span>
                    <span className="font-bold">{formatCurrency(sampelAudit?.nilaiTerpakai.ultimateEadAmount || 0)}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">2. Penelusuran Mundur (Trace-Back Lineage):</h4>
                  <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Piutang Tercatat di Staging CBS</span>
                      <span className="font-bold">{formatCurrency(sampelAudit?.penelusuranMundur.piutangTercatatCbs || 0)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Nilai Margin Masa Depan (Unearned)</span>
                      <span className="font-bold text-red-600">{formatCurrency(sampelAudit?.penelusuranMundur.nilaiMarginMasaDepan || 0)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Pemotongan Matematis Engine Netting</span>
                      <span className="font-bold">{sampelAudit?.penelusuranMundur.keteranganPemotongan}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="font-bold text-slate-800">- Hasil Rekonstruksi Audit Sistem</span>
                      <span className="font-bold text-blue-700">{formatCurrency(sampelAudit?.penelusuranMundur.hasilRekonstruksiAudit || 0)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">3. Kesimpulan Verifikasi:</h4>
                  <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded border border-slate-100">
                    <div className="flex justify-between">
                      <span>- Selisih (Variance)</span>
                      <span className="font-bold text-green-700">{formatCurrency(sampelAudit?.kesimpulanVerifikasi.selisihVariance || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span>- Status Tagging DPS</span>
                      <span className="font-bold text-green-800 bg-green-100 border border-green-300 px-2 py-1 rounded text-xs">{sampelAudit?.kesimpulanVerifikasi.statusTagging}</span>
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
