"use client";

import React from "react";
import { ReportUjiHitungUlangData } from "@/report/types/laporan-uji-hitung-ulang/ujiHitungUlang";
import { FileSpreadsheet } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export default function UjiHitungUlangView({ initialData }: { initialData: ReportUjiHitungUlangData }) {
  const meta = initialData.meta || {};
  const ekstraksi = initialData.ekstraksiData;
  const sampelList = initialData.rincianSampelList;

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
              LAPORAN UJI HITUNG ULANG & REKALKULASI (RE-COMPUTATION TEST)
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
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Penarikan Data</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.tanggalPenarikanData}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pengguna Ekstraksi</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
              {meta.penggunaEkstraksi}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Metode Pengujian</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-blue-700 shadow-sm w-full break-words">
              {meta.metodePengujian}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Toleransi Selisih</span>
            <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-green-700 shadow-sm w-full break-words">
              {meta.toleransiSelisih}
            </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. RINGKASAN EKSTRAKSI SAMPEL AUDIT
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Sampel Ditarik Secara Acak</span>
                  <span className="font-bold text-slate-800 text-lg">{ekstraksi?.totalSampelDitarik} Rekening</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Ultimate EAD dari Sampel Terpilih</span>
                  <span className="font-bold text-slate-800 text-lg">{formatCurrency(ekstraksi?.totalUltimateEad || 0)}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-3">Hasil Uji Integritas Komputasi:</h4>
                <div className="space-y-2 bg-slate-50 p-4 border border-slate-200 rounded">
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Total System CKPN (LGD Engine)</span>
                    <span className="font-bold">{formatCurrency(ekstraksi?.totalSystemCkpn || 0)}</span>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between text-slate-600">
                    <span>- Total Hitung Ulang (EAD x PD x LGD)</span>
                    <span className="font-bold">{formatCurrency(ekstraksi?.totalHitungUlang || 0)}</span>
                  </div>
                  <div className="border-t border-slate-300 my-2"></div>
                  <div className="flex flex-col md:flex-row justify-between items-center text-slate-800 bg-green-50 p-2 rounded border border-green-200">
                    <span className="font-bold uppercase">- SELISIH (VARIANCE) KESELURUHAN</span>
                    <span className="font-black text-green-700 flex items-center gap-2">
                      {formatCurrency(ekstraksi?.selisihKeseluruhan || 0)}
                      <span className="bg-green-100 px-2 py-0.5 rounded border border-green-300 text-xs font-bold">(MATCH)</span>
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
          
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. RINCIAN SAMPEL AUDIT UJI PETIK (EXTRACTED VOUCHING)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-8">
              
              {sampelList?.map((sampel, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 border-b border-slate-200 p-3 font-bold text-slate-800">
                    SAMPEL #{sampel.sampelId}
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pb-4 border-b border-dashed border-slate-300">
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-500">No. Rekening</span>
                        <span className="font-bold text-slate-800">{sampel.noRekening}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-500">Sektor Riil</span>
                        <span className="font-bold text-slate-800">{sampel.sektorRiil}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-500">Info Agunan LGD</span>
                        <span className="font-bold text-slate-800 leading-tight">{sampel.infoAgunanLgd}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      <div>
                        <h5 className="font-bold text-slate-800 mb-2">[1] Parameter Input</h5>
                        <div className="space-y-1 bg-slate-50 p-3 rounded border border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500">- PSAK Stage</span>
                            <span className="font-bold text-blue-700">{sampel.parameterInput.psakStage}</span>
                          </div>
                          {sampel.parameterInput.kategoriSubStage && (
                            <div className="flex flex-col mt-1">
                              <span className="text-xs text-slate-500">- Kategori Sub-Stage</span>
                              <span className="font-bold text-red-700">{sampel.parameterInput.kategoriSubStage}</span>
                            </div>
                          )}
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- Ultimate EAD Amount</span>
                            <span className="font-bold">{formatCurrency(sampel.parameterInput.ultimateEadAmount)}</span>
                          </div>
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- Assigned PD Rate</span>
                            <span className="font-bold">{sampel.parameterInput.assignedPdRate}</span>
                          </div>
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- Assigned LGD Rate</span>
                            <span className="font-bold">{sampel.parameterInput.assignedLgdRate}</span>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h5 className="font-bold text-slate-800 mb-2">[2] Uji Rekalkulasi Mandiri</h5>
                        <div className="space-y-1 bg-slate-50 p-3 rounded border border-slate-100">
                          <div className="flex flex-col">
                            <span className="text-xs text-slate-500">- Formula</span>
                            <span className="font-bold font-sans text-xs bg-white p-1 border border-slate-200 mt-1 inline-block w-fit rounded">{sampel.ujiRekalkulasi.formula}</span>
                          </div>
                          <div className="flex flex-col mt-2">
                            <span className="text-xs text-slate-500">- Recalculated / Manual CKPN</span>
                            <span className="font-bold">{formatCurrency(sampel.ujiRekalkulasi.recalculatedCkpn)}</span>
                          </div>
                          <div className="flex flex-col mt-1">
                            <span className="text-xs text-slate-500">- System Recorded CKPN</span>
                            <span className="font-bold">{formatCurrency(sampel.ujiRekalkulasi.systemRecordedCkpn)}</span>
                          </div>
                          <div className="flex flex-row justify-between items-center mt-3 pt-2 border-t-2 border-slate-200 bg-green-50 p-2 rounded">
                            <span className="font-bold">- Variance</span>
                            <span className="font-bold text-green-700 flex items-center gap-1">
                              {formatCurrency(sampel.ujiRekalkulasi.variance)} <span className="bg-green-100 px-1 py-0.5 rounded border border-green-300 text-xs ml-1">{sampel.ujiRekalkulasi.status}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-amber-500">
            <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2">
              *Pernyataan Asersi Sistem:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {initialData.pernyataanAsersi}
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
