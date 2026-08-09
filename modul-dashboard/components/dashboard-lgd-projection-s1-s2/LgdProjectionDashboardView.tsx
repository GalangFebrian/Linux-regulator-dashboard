"use client";

import React, { useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Coins,
  Gauge,
  TrendingUp,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { LgdProjectionFilterData, WatchlistItem, DonutDataItem } from "@/modul-dashboard/services/dashboard-lgd-projection-s1-s2/lgdProjectionDb.service";

export default function LgdProjectionDashboardView({
  initialData,
  initialWatchlistData,
  initialDonutData
}: {
  initialData: LgdProjectionFilterData,
  initialWatchlistData: WatchlistItem[],
  initialDonutData: DonutDataItem[]
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedAkad, setSelectedAkad] = useState(searchParams.get("akad") || initialData.akadList[0]?.sandi || "ALL");
  const [selectedDate, setSelectedDate] = useState(searchParams.get("date") || initialData.posisiData);

  const handleFilterChange = (akad: string, date: string) => {
    setSelectedAkad(akad);
    setSelectedDate(date);
    const params = new URLSearchParams();
    if (akad) params.set("akad", akad);
    if (date) params.set("date", date);
    router.push(`?${params.toString()}`);
  };

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 10;

  // Reset page when data changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [initialWatchlistData]);

  const totalPages = Math.ceil(initialWatchlistData.length / itemsPerPage);
  const currentTableData = initialWatchlistData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-200 p-4 sm:p-6 font-sans">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-5 h-5 bg-emerald-500 rounded-sm flex items-center justify-center">
              <div className="w-3 h-3 border-2 border-white rounded-full"></div>
            </div>
            <span className="text-emerald-500 text-sm font-semibold tracking-wide">
              PT MADANI INTELSYSDATA
            </span>
            <span className="text-slate-500 text-sm">|</span>
            <span className="text-slate-400 text-sm">ECL INTEGRATION HUB</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">
            LGD Projection & Recovery Framework (S1 & S2)
          </h1>
          <h2 className="text-sm text-slate-400 font-medium">
            MASTER DASHBOARD: FORWARD-LOOKING LGD KPI (S1 & S2 ONLY)
          </h2>
        </div>

        <div className="flex flex-col gap-2 mt-4 md:mt-0">
          <div className="flex items-center gap-2 text-sm justify-end">
            <span className="text-slate-400">Posisi Data:</span>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleFilterChange(selectedAkad, e.target.value)}
                className="bg-slate-800/80 border border-slate-700 rounded px-3 py-1.5 w-40 text-slate-200 outline-none focus:border-slate-500 cursor-pointer [color-scheme:dark]"
              />
            </div>

            <span className="text-slate-400 ml-4">Akad:</span>
            <div className="relative">
              <select
                value={selectedAkad}
                onChange={(e) => handleFilterChange(e.target.value, selectedDate)}
                className="bg-slate-800/80 border border-slate-700 rounded px-3 py-1.5 w-48 text-slate-200 appearance-none outline-none focus:border-slate-500 cursor-pointer"
              >
                {initialData.akadList.map((akad, idx) => (
                  <option key={idx} value={akad.sandi}>{akad.keterangan}</option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm justify-end">
            <span className="text-slate-400">Cabang:</span>
            <div className="relative">
              <select className="bg-slate-800/80 border border-slate-700 rounded px-3 py-1.5 w-56 text-slate-200 appearance-none outline-none focus:border-slate-500 cursor-pointer">
                <option value="KONSOLIDASI NASIONAL">KONSOLIDASI NASIONAL</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <ChevronDown className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Executive Summary */}
      <h3 className="text-sm font-bold text-white mb-3 tracking-wide">
        EXECUTIVE LGD & EAD SUMMARY (FORWARD-LOOKING IMPACT)
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {/* TOTAL EAD */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-lg">
            <Coins className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-semibold mb-1">
              TOTAL EAD (S1 & S2)
            </div>
            <div className="text-2xl font-bold text-blue-400">Rp 10.5 Triliun</div>
            <div className="text-xs text-slate-500 mt-1">Eksposur Berjalan</div>
            <div className="text-xs text-slate-500">(Baki Debet+Komitmen)</div>
          </div>
        </div>

        {/* PROJECTED AVG LGD */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-lg">
            <Gauge className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-semibold mb-1">
              PROJECTED AVG LGD
            </div>
            <div className="text-2xl font-bold text-emerald-400">38.5%</div>
            <div className="text-xs text-slate-500 mt-1">(Weighted by EAD)</div>
          </div>
        </div>

        {/* TOTAL PROJECTED LOSS */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-rose-500/10 rounded-lg">
            <TrendingUp className="w-8 h-8 text-rose-400" />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-semibold mb-1">
              TOTAL PROJECTED LOSS
            </div>
            <div className="text-2xl font-bold text-rose-400">Rp 4.04 Triliun</div>
            <div className="text-xs text-slate-500 mt-1">(Jika S1/S2 Default)</div>
            <div className="text-xs text-slate-500">(EAD x Proyeksi LGD)</div>
          </div>
        </div>

        {/* UNSECURED FLOOR ALERT */}
        <div className="bg-rose-950/20 border border-rose-900/50 rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-rose-500/10 rounded-lg">
            <AlertTriangle className="w-8 h-8 text-rose-500" />
          </div>
          <div>
            <div className="text-xs text-rose-400/80 font-semibold mb-1">
              UNSECURED FLOOR ALERT
            </div>
            <div className="text-2xl font-bold text-rose-500">12 Fasilitas</div>
            <div className="text-xs text-rose-400/70 mt-1">(Batas Bawah Aman)</div>
            <div className="text-xs text-rose-500 mt-0.5">[ MENEMBUS FLOOR ]</div>
          </div>
        </div>
      </div>

      {/* Row 2: Charts */}
      <h3 className="text-sm font-bold text-white mb-3 tracking-wide mt-8">
        LGD METHODOLOGY & RECOVERY COMPONENT ANALYTICS
      </h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* CHART A */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-5">
          <div className="text-sm font-bold text-white mb-1">
            CHART A: DISTRIBUSI EAD BERDASARKAN METODE LGD (DONUT)
          </div>
          <div className="text-xs text-slate-400 mb-4">
            (Alokasi portofolio terhadap 7 pendekatan PSAK 413)
          </div>
          <div className="flex flex-col md:flex-row items-center">
            <div className="w-48 h-48 relative">
              {initialDonutData.every(d => d.value === 0) ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-[120px] h-[120px] rounded-full border-[16px] border-slate-700/50"></div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[...initialDonutData]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      stroke="none"
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {initialDonutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                      itemStyle={{ color: '#e2e8f0' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
              {/* Inner shadow overlay for donut hole */}
              <div className="absolute inset-0 rounded-full shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] pointer-events-none"></div>
            </div>
            <div className="flex flex-col gap-2 mt-4 md:mt-0 md:ml-8">
              {initialDonutData.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <div
                    className="w-3 h-3 rounded-sm"
                    style={{ backgroundColor: item.fill }}
                  ></div>
                  <span className="text-blue-400 font-medium">[{item.value}%]</span>
                  <span className="text-slate-300">{item.name}</span>
                </div>
              ))}
              {initialDonutData.length === 0 && (
                <div className="text-xs text-slate-500 italic">Data tidak tersedia untuk filter yang dipilih</div>
              )}
            </div>
          </div>
        </div>

        {/* CHART B */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg p-5">
          <div className="text-sm font-bold text-white mb-1">
            CHART B: SIMULASI KOMPONEN PENGURANG KERUGIAN (BAR)
          </div>
          <div className="text-xs text-slate-400 mb-6">
            (Dari total EAD, apa yang menyelamatkan bank?)
          </div>

          <div className="relative pl-8 pr-6 pb-6 mt-4 flex gap-10">
            {/* Chart Grid and Bars */}
            <div className="relative w-[65%] shrink-0">
              {/* Custom Horizontal Range Bars Grid */}
              <div className="absolute top-0 bottom-0 left-0 w-px bg-slate-700"></div>
              <div className="absolute top-0 bottom-0 left-[25%] w-px bg-slate-800/50"></div>
              <div className="absolute top-0 bottom-0 left-[50%] w-px bg-slate-800/50"></div>
              <div className="absolute top-0 bottom-0 left-[75%] w-px bg-slate-800/50"></div>
              <div className="absolute top-0 bottom-0 right-0 w-px bg-slate-800/50"></div>

              <div className="flex flex-col justify-between h-56 pt-2 pb-2">
                {/* Bar 4 (Top) */}
                <div className="relative h-7 flex items-center z-10">
                  <div className="absolute -left-6 text-sm text-slate-300 font-medium">4</div>
                  <div className="absolute left-0 w-[53.75%] h-5 bg-sky-500/20 border border-sky-400 rounded-l-sm shadow-[0_0_8px_rgba(56,189,248,0.4)] z-20"></div>
                  <div className="absolute left-[53.75%] w-[46.25%] h-5 bg-emerald-500/20 border border-emerald-400 border-l-0 shadow-[0_0_8px_rgba(52,211,153,0.4)] z-20"></div>
                  <div className="absolute left-[100%] w-[2.5%] h-5 bg-rose-500/20 border border-rose-500 border-l-0 rounded-r-sm shadow-[0_0_8px_rgba(244,63,94,0.4)] z-20"></div>
                </div>

                {/* Bar 3 */}
                <div className="relative h-7 flex items-center z-10">
                  <div className="absolute -left-6 text-sm text-slate-300 font-medium">3</div>
                  <div className="absolute left-0 w-[56.25%] h-5 bg-sky-500/20 border border-sky-400 rounded-l-sm shadow-[0_0_8px_rgba(56,189,248,0.4)] z-20"></div>
                  <div className="absolute left-[56.25%] w-[43.75%] h-5 bg-emerald-500/20 border border-emerald-400 border-l-0 rounded-r-sm shadow-[0_0_8px_rgba(52,211,153,0.4)] z-20"></div>
                </div>

                {/* Bar 2 */}
                <div className="relative h-7 flex items-center z-10">
                  <div className="absolute -left-6 text-sm text-slate-300 font-medium">2</div>
                  <div className="absolute left-0 w-[55%] h-5 bg-sky-500/20 border border-sky-400 rounded-l-sm shadow-[0_0_8px_rgba(56,189,248,0.4)] z-20"></div>
                  <div className="absolute left-[55%] w-[32.5%] h-5 bg-emerald-500/20 border border-emerald-400 border-l-0 shadow-[0_0_8px_rgba(52,211,153,0.4)] z-20"></div>
                  <div className="absolute left-[87.5%] w-[12.5%] h-5 bg-rose-500/20 border border-rose-500 border-l-0 rounded-r-sm shadow-[0_0_8px_rgba(244,63,94,0.4)] z-20"></div>
                </div>

                {/* Bar 1 (Bottom) */}
                <div className="relative h-7 flex items-center z-10">
                  <div className="absolute -left-6 text-sm text-slate-300 font-medium">1</div>
                  <div className="absolute left-0 w-[51.25%] h-5 bg-sky-500/20 border border-sky-400 rounded-l-sm shadow-[0_0_8px_rgba(56,189,248,0.4)] z-20"></div>
                  <div className="absolute left-[51.25%] w-[53.75%] h-5 bg-rose-500/20 border border-rose-500 border-l-0 rounded-r-sm shadow-[0_0_8px_rgba(244,63,94,0.4)] z-20"></div>
                </div>

                {/* Zero Line */}
                <div className="relative h-6 flex items-center z-10">
                  <div className="absolute -left-6 text-sm text-slate-300 font-medium">0</div>
                </div>
              </div>

              {/* X Axis Labels */}
              <div className="absolute -bottom-6 left-0 right-0 flex justify-between text-xs text-slate-500">
                <span className="-ml-1">0</span>
                <span className="-ml-1 text-center">1</span>
                <span className="-ml-1 text-center">2</span>
                <span className="-ml-1 text-center">3</span>
                <span className="-ml-1 text-right">4</span>
              </div>

              {/* Y Axis Label */}
              <div className="absolute -left-10 top-1/2 -rotate-90 origin-center text-xs text-slate-500 whitespace-nowrap -translate-x-4">
                Rp Triliun
              </div>
            </div>

            {/* Labels Area */}
            <div className="flex-1 flex flex-col justify-between h-56 pt-2 pb-2">
              <div className="flex items-center h-7 text-sm text-slate-200 truncate">
                Cash Recovery (Proyeksi Cicilan)
              </div>
              <div className="flex items-center h-7 text-sm text-slate-200 truncate">
                Collateral Recovery (Jual Agunan)
              </div>
              <div className="flex items-center h-7 text-sm text-slate-200 truncate">
                Service Provider (Klaim Asuransi)
              </div>
              <div className="flex items-center h-7 text-sm text-slate-200 whitespace-normal leading-tight">
                Direct Cost & Haircut (Beban/Diskon)
              </div>
              {/* Spacer for 0 line */}
              <div className="h-6"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Actionable Watchlist */}
      <h3 className="text-sm font-bold text-white mb-3 tracking-wide mt-8">
        ACTIONABLE WATCHLIST - TOP PROJECTED LGD (S1 & S2)
      </h3>
      <div className="bg-slate-900/60 border border-slate-700/50 rounded-lg overflow-hidden">
        <div className="p-3 bg-slate-800/50 border-b border-slate-700/50">
          <span className="text-sm font-bold text-white">
            TABLE C: FASILITAS S1/S2 DENGAN PROYEKSI LGD TERTINGGI
          </span>
          <span className="text-xs text-slate-400 ml-2">
            (RISIKO KERUGIAN ABSOLUT TERBESAR JIKA DEFAULT)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/30 text-xs font-semibold text-slate-300 border-b border-slate-700/50">
              <tr>
                <th className="px-4 py-3">CIF</th>
                <th className="px-4 py-3">Nama Nasabah</th>
                <th className="px-4 py-3">Deskripsi Usaha / Aset</th>
                <th className="px-4 py-3">EAD</th>
                <th className="px-4 py-3">Metode LGD</th>
                <th className="px-4 py-3">Proyeksi LGD</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {currentTableData.map((row, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-slate-800/30 ${row.isAlert ? 'text-rose-400' : 'text-slate-300'}`}
                >
                  <td className="px-4 py-3 font-medium text-slate-400">{row.cif}</td>
                  <td className="px-4 py-3 text-white">{row.nama}</td>
                  <td className="px-4 py-3">{row.deskripsi}</td>
                  <td className="px-4 py-3">{row.ead}</td>
                  <td className="px-4 py-3">{row.metode}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span>{row.proyeksi}</span>
                      {row.isAlert && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
                    </div>
                  </td>
                  <td className="px-4 py-3">{row.status}</td>
                </tr>
              ))}
              {initialWatchlistData.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Tidak ada data fasilitias S1/S2 untuk filter yang dipilih
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-700/50 flex justify-between items-center bg-slate-800/30">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-slate-700 text-slate-200 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors text-sm"
            >
              Sebelumnya
            </button>
            <span className="text-sm text-slate-400">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-slate-700 text-slate-200 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-600 transition-colors text-sm"
            >
              Selanjutnya
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
