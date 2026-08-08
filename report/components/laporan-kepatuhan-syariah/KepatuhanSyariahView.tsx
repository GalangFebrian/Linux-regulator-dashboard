"use client";

import React from "react";
import { ReportKepatuhanSyariahData } from "@/report/types/laporan-kepatuhan-syariah/kepatuhanSyariah";
import { FileSpreadsheet } from "lucide-react";

export default function KepatuhanSyariahView({ initialData }: { initialData: ReportKepatuhanSyariahData }) {
  const meta = initialData.meta || {};
  const data = initialData.data || [];

  const formatMiliar = (num: number) => {
    return `Rp ${(num / 1000000000).toFixed(2)} Milyar`;
  };

  const handleExportExcel = async () => {
    alert("Export feature would be integrated here.");
  };

  return (
    <div className="bg-white min-h-screen pb-12 w-full">
      {/* Header */}
      <div className="pt-8 pb-6 px-4 md:px-8 relative mb-2 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
        <div className="flex-1 w-full text-center md:text-left">
          <h1 className="text-xl md:text-2xl lg:text-[28px] font-black text-slate-800 tracking-wider uppercase mb-2 text-center">
            {meta.bankName || "PT BANK SYARIAH XYZ"}
          </h1>
          <h2 className="text-xs md:text-sm font-bold text-slate-600 uppercase tracking-widest text-center">
            LAPORAN IDENTIFIKASI HALAL &amp; KEPATUHAN SYARIAH (SHARIA COMPLIANCE)
          </h2>
          <h3 className="text-[10px] md:text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1 text-center">
            MODUL LGD - KONDISI ASET (SEKTOR RIIL)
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
      <div className="mx-4 md:mx-8 mb-6 bg-[#F8F9FA] border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Posisi Data</span>
          <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
            {meta.tanggalPosisiData || "31 Juli 2026"}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tanggal Cetak</span>
          <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
            {meta.tanggalCetak || "06 Agustus 2026"}
          </div>
        </div>
        <div className="flex flex-col gap-1 sm:col-span-2 md:col-span-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Distribusi</span>
          <div className="bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 shadow-sm w-full break-words">
            {meta.distribusi || "Direktur Manajemen Risiko, Dewan Pengawas Syariah (DPS)"}
          </div>
        </div>
      </div>

      {/* Content/Data Section */}
      <div className="mx-4 md:mx-8 mb-6">
        <div className="mb-6">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-l-[3px] border-[#00875A] pl-2 mb-3">
            A. MATRIKS PROFIL KEPATUHAN SYARIAH (SHARIA COMPLIANCE PORTFOLIO)
          </h3>
          <div className="overflow-x-auto border border-slate-200 w-full shadow-sm">
            <table className="w-full text-left font-mono text-xs md:text-sm border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b-2 border-slate-300">
                  <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs">
                    Status Kepatuhan<br/><span className="text-[10px] text-slate-500">(Halal Flag)</span>
                  </th>
                  <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs">Kategori Pelanggaran</th>
                  <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-center">Jml Aset</th>
                  <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-right">
                    Input NRV<br/><span className="text-[10px] text-slate-500">(Sblm Filter)</span>
                  </th>
                  <th className="px-3 py-3 md:px-4 md:py-2 border-r border-slate-200 font-bold uppercase text-xs text-right">
                    Penalti Syariah<br/><span className="text-[10px] text-slate-500">(Write-Off)</span>
                  </th>
                  <th className="px-3 py-3 md:px-4 md:py-2 font-bold uppercase text-xs text-right">
                    Cleansed NRV<br/><span className="text-[10px] text-slate-500">(Masuk ke DCF)</span>
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {data.length > 0 ? (
                  data.map((item, idx) => {
                    const isNonHalal = item.statusKepatuhan.includes("NON-HALAL");
                    return (
                      <tr key={idx} className={`border-b border-slate-200 hover:bg-slate-50 ${isNonHalal ? 'bg-red-50 hover:bg-red-100 text-red-900' : ''}`}>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 whitespace-nowrap font-bold">
                          {isNonHalal ? (
                            <span className="text-red-700">{item.statusKepatuhan}</span>
                          ) : (
                            <span className="text-[#00875A]">{item.statusKepatuhan}</span>
                          )}
                        </td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 whitespace-nowrap">{item.kategoriPelanggaran}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center font-bold">{item.jumlahAset}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right">{formatMiliar(item.inputNrv)}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right font-bold text-red-600">{formatMiliar(item.penaltiSyariah)}</td>
                        <td className="px-3 py-2 md:px-4 md:py-2 text-right font-bold text-[#00875A]">{formatMiliar(item.cleansedNrv)}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-4 text-center text-slate-500 italic">Data tidak tersedia</td>
                  </tr>
                )}
                {/* Total Row */}
                <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold uppercase tracking-wider text-slate-800">
                  <td colSpan={2} className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200">TOTAL PORTOFOLIO</td>
                  <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-center">
                    {data.reduce((acc, curr) => acc + curr.jumlahAset, 0)}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right">
                    {formatMiliar(data.reduce((acc, curr) => acc + curr.inputNrv, 0))}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-2 border-r border-slate-200 text-right text-red-600">
                    {formatMiliar(data.reduce((acc, curr) => acc + curr.penaltiSyariah, 0))}
                  </td>
                  <td className="px-3 py-2 md:px-4 md:py-2 text-right text-[#00875A]">
                    {formatMiliar(data.reduce((acc, curr) => acc + curr.cleansedNrv, 0))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Highlight/Conclusion */}
      <div className="mx-4 md:mx-8 mb-6">
        <div className="bg-red-50 border border-red-300 p-4 md:p-5 shadow-sm">
          <h3 className="text-xs font-bold text-red-800 uppercase tracking-wider mb-3 border-b border-red-200 pb-2">
            B. NOTIFIKASI ESKALASI DEWAN PENGAWAS SYARIAH (DPS) - RED ALERT
          </h3>
          <p className="text-xs text-red-900 leading-relaxed font-medium mb-3">
            Telah ditemukan <span className="font-bold underline decoration-red-500 decoration-2">3 (tiga) Underlying Asset</span> yang terbukti beralih fungsi menjadi kegiatan Non-Halal berdasarkan inspeksi lapangan terakhir.
          </p>
          <div className="mb-3">
            <span className="text-xs font-bold text-red-900 block mb-1">Tindakan Sistem (Automated Action):</span>
            <ol className="list-decimal pl-5 space-y-1 text-xs text-red-900 leading-relaxed font-medium">
              <li>Nilai Pemulihan Komersial sebesar <span className="font-bold">Rp 2.17 Miliar</span> telah DIHANGUSKAN (100% Penalty) dari engine LGD agar tidak diakui sebagai pengurang kerugian kredit.</li>
              <li>Ketiga rekening tersebut langsung memicu kenaikan LGD (Loss Given Default) menjadi 100% (Blanko), sehingga pencadangan (CKPN) dibentuk penuh.</li>
            </ol>
          </div>
          <div>
            <span className="text-xs font-bold text-red-900 block mb-1">Rekomendasi Tindak Lanjut:</span>
            <p className="text-xs text-red-900 leading-relaxed font-medium">
              Aset terkait harus segera dilelang paksa (Fire-Sale) dan seluruh hasil pemulihan dananya <span className="font-bold">WAJIB</span> dimasukkan ke dalam rekening Dana Kebajikan (Qardhul Hasan), bukan sebagai pendapatan/pemulihan komersial bank.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-4 md:mx-8 mb-8">
        <div className="bg-[#FFF9E6] border border-[#FDE047] p-4 md:p-5 shadow-sm font-mono text-xs text-amber-900">
          <h3 className="font-bold uppercase tracking-wider mb-3 border-b border-amber-200 pb-2">
            C. SAMPEL AUDIT PELANGGARAN
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p>Agunan ID          : <span className="font-bold">COL-RKO-7712</span></p>
              <p>No Rekening        : MMQ-0991223</p>
              <p>Inspeksi Riil      : &quot;Ruko disewakan secara sepihak oleh debitur untuk gudang miras.&quot;</p>
              <p>Kategori           : <span className="font-bold text-red-700">KHAMR</span></p>
            </div>
            <div>
              <p>Eksekusi Sistem    : <span className="font-bold text-red-700">Cleansed NRV = 0.00 (Penalti Syariah Aktif)</span> -&gt; [ VALID ]</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-8">
        <div className="border-t-[4px] border-double border-slate-300 w-full mt-4 mb-4"></div>
      </div>

      {/* Footer */}
      <div className="pb-8 text-center px-4 md:px-8">
        <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-widest">
          Engine LGD Syariah &amp; Kepatuhan - Arsitektur oleh PT Madani Intelsysdata
        </p>
        <p className="text-[9px] md:text-[10px] text-slate-400 font-mono mt-2 break-all">
          Digital WORM Signature: {meta.wormSignature || "5d6e7f8a9b0c-DPS-ALERT-HALAL-CHECK-20260731"}
        </p>
      </div>

    </div>
  );
}
