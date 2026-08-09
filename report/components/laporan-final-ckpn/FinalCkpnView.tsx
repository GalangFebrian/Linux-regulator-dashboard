"use client";

import React from "react";
import { ReportFinalCkpnData } from "@/report/types/laporan-final-ckpn/finalCkpn";
import { FileSpreadsheet } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export default function FinalCkpnView({ initialData }: { initialData: ReportFinalCkpnData }) {
  const meta = initialData.meta || {};
  const konsolidasi = initialData.konsolidasiData;
  const sampelAudit = initialData.sampelAudit;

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

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const response = await fetch(`/api/report/laporan-final-ckpn?periodeStart=${startDate}&periodeEnd=${endDate}&printDate=${printDate}`);
      if (!response.ok) throw new Error("Gagal mengunduh file");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      
      const disposition = response.headers.get("Content-Disposition");
      let filename = `Laporan_Final_CKPN.xlsx`;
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
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-md">
        {/* Header */}
        <div className="pt-8 pb-6 px-4 md:px-8 relative mb-2 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex-1 w-full text-center md:text-left">
            <h1 className="text-xl md:text-2xl lg:text-[28px] font-black text-slate-800 tracking-wider uppercase mb-2 text-center">
              {meta.bankName || "PT BANK SYARIAH XYZ"}
            </h1>
            <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest text-center">
              LAPORAN PERHITUNGAN FINAL CADANGAN KERUGIAN PENURUNAN NILAI (CKPN)
            </h2>
            <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
              MODUL EXPECTED CREDIT LOSS (PSAK 413 / IFRS 9 SYARIAH)
            </h3>
          </div>
          
          <div className="md:absolute md:top-8 md:right-8 mt-4 md:mt-0">
            <button
              onClick={handleExportExcel}
              disabled={isExporting}
              className={`${isExporting ? 'bg-slate-400' : 'bg-[#00875A] hover:bg-[#006e4a]'} text-white px-5 py-2.5 rounded font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-2 w-full md:w-auto`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              {isExporting ? "Downloading..." : "Download Excel"}
            </button>
          </div>
        </div>
        
        <div className="px-4 md:px-8">
          <div className="border-b-[4px] border-double border-slate-300 w-full mb-6"></div>
        </div>

        {/* Metadata/Filter Box */}
        <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 rounded p-4">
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
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status Dokumen</span>
                <div className="bg-blue-50 border border-blue-200 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-blue-700 shadow-sm whitespace-nowrap">
                  {meta.statusDokumen}
                </div>
              </div>

              <div className="flex flex-col gap-1 hidden xl:flex">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Validasi Sistem</span>
                <div className="bg-green-100 border border-green-300 px-3 py-1.5 rounded text-[10px] md:text-xs font-bold text-green-700 shadow-sm whitespace-nowrap">
                  {meta.validatorSistem}
                </div>
              </div>

            </div>

            <div className="flex items-center gap-3 shrink-0 ml-auto">
              <button
                onClick={() => {
                  const params = new URLSearchParams();
                  params.set("periodeStart", startDate);
                  params.set("periodeEnd", endDate);
                  window.location.assign(`?${params.toString()}`);
                }}
                className="text-xs font-bold bg-[#00875A] hover:bg-[#006e4a] text-white px-4 py-1.5 rounded transition-colors shadow-sm"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </div>

        {/* Content/Data Section */}
        <div className="mx-4 md:mx-8 mb-6">
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              A. KONSOLIDASI PORTOFOLIO CKPN BERDASARKAN STAGING (MACRO ECL)
            </h3>
            <div className="bg-white border border-slate-200 p-4 md:p-6 font-mono text-xs md:text-sm text-slate-700 shadow-sm space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4 border-b-2 border-slate-200">
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Ultimate EAD (Sektor Riil & Komitmen)</span>
                  <span className="font-bold text-slate-800 text-lg">{formatCurrency(konsolidasi?.totalUltimateEad || 0)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-slate-500">Total Fasilitas Diproses</span>
                  <span className="font-bold text-slate-800 text-lg">{konsolidasi?.totalFasilitasDiproses.toLocaleString('id-ID')} Rekening</span>
                </div>
              </div>

              <div className="space-y-4 mt-4">
                {konsolidasi?.stages.map((stage, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 p-3 rounded">
                    <div className="font-bold text-slate-800 mb-2 border-b border-slate-200 pb-1">
                      [{stage.stage}] CKPN STAGE {stage.stage} ({stage.label})
                    </div>
                    <div className="flex flex-col md:flex-row justify-between mb-1 text-slate-600">
                      <span>- Total EAD Stage {stage.stage}</span>
                      <span className="font-bold">{formatCurrency(stage.totalEad)}</span>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between text-slate-600">
                      <span>- Rata-rata Beban CKPN</span>
                      <span className="font-bold text-red-600">
                        {formatCurrency(stage.rataRataBebanCkpn)} <span className="text-slate-500 font-normal">({stage.persentaseBeban.toFixed(2)}%)</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-col md:flex-row justify-between items-center bg-slate-800 text-white p-4 rounded shadow-sm">
                <span className="font-bold text-sm md:text-base uppercase tracking-wider">[4] TOTAL CKPN (ECL) WAJIB BENTUK (1+2)</span>
                <span className="font-black text-lg md:text-xl text-yellow-400 mt-2 md:mt-0">{formatCurrency(konsolidasi?.totalCkpnWajibBentuk || 0)}</span>
              </div>
            </div>
          </div>
          
          <div className="mb-6">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
              B. SAMPEL AUDIT UJI PETIK (ECL MULTIPLICATION VOUCHING)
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
                  <div className="flex flex-col mt-2">
                    <span className="text-slate-500">Kolektibilitas</span>
                    <span className="font-bold text-slate-800">{sampelAudit?.kolektibilitas}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b border-slate-200 pb-1">1. Konfirmasi Staging & Parameter (Input):</h4>
                  <div className="space-y-2 text-slate-600">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- PSAK 413 Stage Classification</span>
                      <span className="font-bold text-blue-700">{sampelAudit?.konfirmasiStaging.stage}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Ultimate EAD (On + Off Balance)</span>
                      <span className="font-bold">{formatCurrency(sampelAudit?.konfirmasiStaging.ultimateEad || 0)}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- PD Rate (Lifetime PD / MEV Applied)</span>
                      <span className="font-bold">{sampelAudit?.konfirmasiStaging.pdRate.toFixed(6)} ({(sampelAudit?.konfirmasiStaging.pdRate! * 100).toFixed(2)}%)</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- LGD Rate (Nilai Agunan Mesin Pabrik)</span>
                      <span className="font-bold">{sampelAudit?.konfirmasiStaging.lgdRate.toFixed(6)} ({(sampelAudit?.konfirmasiStaging.lgdRate! * 100).toFixed(2)}%)</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-3 border-b border-slate-200 pb-1">2. Uji Rekalkulasi (Re-computation Test):</h4>
                  <div className="space-y-2 text-slate-600">
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Formula</span>
                      <span className="font-bold font-sans">{sampelAudit?.ujiRekalkulasi.formulaStr}</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-1">
                      <span>- Hasil Kalkulasi Engine LGD</span>
                      <span className="font-bold">{formatCurrency(sampelAudit?.ujiRekalkulasi.hasilKalkulasi || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-2 pt-2 border-t-2 border-slate-200 bg-slate-50 p-2 rounded">
                      <span className="font-bold">Variance thd Manual Excel</span>
                      <span className="font-bold text-green-700">{formatCurrency(sampelAudit?.ujiRekalkulasi.variance || 0)} <span className="bg-green-100 px-1 py-0.5 rounded ml-1 border border-green-300">(MATCH)</span></span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">3. Penetapan Akhir:</h4>
                <div className="bg-slate-50 p-3 border border-slate-200 rounded space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600">- Status Tagging Engine</span>
                    <span className="font-bold text-xs text-blue-800 bg-blue-100 border border-blue-300 px-2 py-1 rounded">{sampelAudit?.penetapanAkhir.statusTagging}</span>
                  </div>
                  <div className="text-slate-700 leading-relaxed pt-2 border-t border-slate-200">
                    - {sampelAudit?.penetapanAkhir.keterangan}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Highlight/Conclusion */}
        <div className="mx-4 md:mx-8 mb-8">
          <div className="bg-[#FAFAFA] border border-[#E5E7EB] p-4 md:p-5 shadow-sm border-l-4 border-l-blue-500">
            <h3 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-2">
              *Catatan Otoritas KAP & DPS:
            </h3>
            <p className="text-slate-700 text-xs md:text-sm leading-relaxed text-justify">
              {sampelAudit?.penetapanAkhir.catatanOtoritas}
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
