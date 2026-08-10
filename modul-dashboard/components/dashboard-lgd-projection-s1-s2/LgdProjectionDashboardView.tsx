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
import { LgdProjectionFilterData, WatchlistItem, DonutDataItem, ChartBData, ExecutiveSummaryData } from "@/modul-dashboard/services/dashboard-lgd-projection-s1-s2/lgdProjectionDb.service";

export default function LgdProjectionDashboardView({
  initialData,
  initialWatchlistData,
  initialDonutData,
  initialChartBData,
  initialExecutiveSummaryData
}: {
  initialData: LgdProjectionFilterData,
  initialWatchlistData: WatchlistItem[],
  initialDonutData: DonutDataItem[],
  initialChartBData: ChartBData,
  initialExecutiveSummaryData: ExecutiveSummaryData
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

  // Chart B calculations
  const getWidth = (val: number) => {
    if (!initialChartBData?.ead || initialChartBData.ead === 0) return 0;
    return Math.min(50, Math.max(0, (val / initialChartBData.ead) * 50));
  };

  const cashW1 = getWidth(initialChartBData?.cashRecovery || 0);
  const cashW2 = getWidth(initialChartBData?.selisihCashRecovery || 0);

  const colW1 = getWidth(initialChartBData?.collateralRecovery || 0);
  const colW2 = getWidth(initialChartBData?.selisihCollateralRecovery || 0);

  const asurW1 = getWidth(initialChartBData?.nominalAsuransi || 0);
  const asurW2 = getWidth(initialChartBData?.selisihAsuransi || 0);

  const costW1 = getWidth(initialChartBData?.directCostHaircut || 0);
  const costW2 = getWidth(initialChartBData?.selisihDcHaircut || 0);

  const formatValue = (val: number) => {
    if (val >= 1_000_000_000_000) return (val / 1_000_000_000_000).toFixed(1) + " T";
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + " M";
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(1) + " Jt";
    return val.toLocaleString('id-ID');
  };

  const eadVal = initialChartBData?.ead || 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 sm:p-6 font-sans">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-5 h-5 bg-emerald-600 rounded-sm flex items-center justify-center">
              <div className="w-3 h-3 border-2 border-white rounded-full"></div>
            </div>
            <span className="text-emerald-700 text-sm font-semibold tracking-wide">
              PT MADANI INTELSYSDATA
            </span>
            <span className="text-slate-400 text-sm">|</span>
            <span className="text-slate-500 text-sm font-medium">ECL INTEGRATION HUB</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">
            LGD Projection & Recovery Framework (S1 & S2)
          </h1>
          <h2 className="text-sm text-slate-500 font-medium">
            MASTER DASHBOARD: FORWARD-LOOKING LGD KPI (S1 & S2 ONLY)
          </h2>
        </div>

        <div className="flex flex-col gap-2 mt-4 md:mt-0">
          <div className="flex items-center gap-2 text-sm justify-end">
            <span className="text-slate-600 font-medium">Posisi Data:</span>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleFilterChange(selectedAkad, e.target.value)}
                className="bg-white border border-slate-300 rounded px-3 py-1.5 w-40 text-slate-800 outline-none focus:border-emerald-600 cursor-pointer"
              />
            </div>

            <span className="text-slate-600 font-medium ml-4">Akad:</span>
            <div className="relative">
              <select
                value={selectedAkad}
                onChange={(e) => handleFilterChange(e.target.value, selectedDate)}
                className="bg-white border border-slate-300 rounded px-3 py-1.5 w-48 text-slate-800 appearance-none outline-none focus:border-emerald-600 cursor-pointer"
              >
                {initialData.akadList.map((akad, idx) => (
                  <option key={idx} value={akad.sandi}>{akad.keterangan}</option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm justify-end">
            <span className="text-slate-600 font-medium">Cabang:</span>
            <div className="relative">
              <select className="bg-white border border-slate-300 rounded px-3 py-1.5 w-56 text-slate-800 appearance-none outline-none focus:border-emerald-600 cursor-pointer">
                <option value="KONSOLIDASI NASIONAL">KONSOLIDASI NASIONAL</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Executive Summary */}
      <h3 className="text-sm font-bold text-slate-800 mb-3 tracking-wide">
        EXECUTIVE LGD & EAD SUMMARY (FORWARD-LOOKING IMPACT)
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {/* TOTAL EAD */}
        <div className="bg-blue-50 border border-blue-200 shadow-sm rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-white rounded-lg border border-blue-200">
            <Coins className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <div className="text-xs text-blue-600/80 font-bold mb-1">
              TOTAL EAD (S1 & S2)
            </div>
            <div className="text-2xl font-bold text-blue-700">Rp {formatValue(initialExecutiveSummaryData?.totalEad || 0)}</div>
            <div className="text-xs text-blue-600/70 mt-1">Eksposur Berjalan</div>
            <div className="text-[10px] text-blue-600/70">(Baki Debet+Komitmen)</div>
          </div>
        </div>

        {/* PROJECTED AVG LGD */}
        <div className="bg-emerald-50 border border-emerald-200 shadow-sm rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-white rounded-lg border border-emerald-200">
            <Gauge className="w-8 h-8 text-emerald-600" />
          </div>
          <div>
            <div className="text-xs text-emerald-700/80 font-bold mb-1">
              PROJECTED AVG LGD
            </div>
            <div className="text-2xl font-bold text-emerald-700">{(initialExecutiveSummaryData?.projectedAvgLgd || 0).toFixed(1)}%</div>
            <div className="text-[10px] text-emerald-700/70 mt-1">(Weighted by EAD)</div>
          </div>
        </div>

        {/* TOTAL PROJECTED LOSS */}
        <div className="bg-rose-50 border border-rose-200 shadow-sm rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-white rounded-lg border border-rose-200">
            <TrendingUp className="w-8 h-8 text-rose-600" />
          </div>
          <div>
            <div className="text-xs text-rose-700/80 font-bold mb-1">
              TOTAL PROJECTED LOSS
            </div>
            <div className="text-2xl font-bold text-rose-700">Rp {formatValue(initialExecutiveSummaryData?.totalProjectedLoss || 0)}</div>
            <div className="text-[10px] text-rose-700/70 mt-1">(Jika S1/S2 Default)</div>
            <div className="text-[10px] text-rose-700/70">(EAD x Proyeksi LGD)</div>
          </div>
        </div>

        {/* UNSECURED FLOOR ALERT */}
        <div className="bg-red-100 border border-red-300 shadow-sm rounded-lg p-4 flex items-center gap-4">
          <div className="p-3 bg-white rounded-lg border border-red-300">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <div>
            <div className="text-xs text-red-700 font-bold mb-1">
              UNSECURED FLOOR ALERT
            </div>
            <div className="text-2xl font-bold text-red-800">{initialExecutiveSummaryData?.unsecuredFloorAlert || 0} Fasilitas</div>
            <div className="text-[10px] text-red-700 mt-1">(Batas Bawah Aman)</div>
            <div className="text-[10px] text-red-800 font-bold mt-0.5">[ MENEMBUS FLOOR ]</div>
          </div>
        </div>
      </div>

      {/* Row 2: Charts */}
      <h3 className="text-sm font-bold text-slate-800 mb-3 tracking-wide mt-8">
        LGD METHODOLOGY & RECOVERY COMPONENT ANALYTICS
      </h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* CHART A */}
        <div className="bg-white border border-slate-300 shadow-sm rounded-lg p-5">
          <div className="text-sm font-bold text-slate-900 mb-1">
            CHART A: DISTRIBUSI EAD BERDASARKAN METODE LGD (DONUT)
          </div>
          <div className="text-xs text-slate-500 mb-4">
            (Alokasi portofolio terhadap 7 pendekatan PSAK 413)
          </div>
          <div className="flex flex-col md:flex-row items-center">
            <div className="w-48 h-48 relative">
              {initialDonutData.every(d => d.value === 0) ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-[120px] h-[120px] rounded-full border-[16px] border-slate-200"></div>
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
                      contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}
                      itemStyle={{ color: '#1e293b' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
              {/* Inner shadow overlay for donut hole - lighter for white theme */}
              <div className="absolute inset-0 rounded-full shadow-[inset_0_0_15px_rgba(0,0,0,0.1)] pointer-events-none"></div>
            </div>
            <div className="flex flex-col gap-2 mt-4 md:mt-0 md:ml-8">
              {initialDonutData.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2 text-xs">
                  <div
                    className="w-3 h-3 rounded-sm"
                    style={{ backgroundColor: item.fill }}
                  ></div>
                  <span className="text-slate-700 font-bold">[{item.value}%]</span>
                  <span className="text-slate-600 font-medium">{item.name}</span>
                </div>
              ))}
              {initialDonutData.length === 0 && (
                <div className="text-xs text-slate-500 italic">Data tidak tersedia untuk filter yang dipilih</div>
              )}
            </div>
          </div>
        </div>

        {/* CHART B */}
        <div className="bg-white border border-slate-300 shadow-sm rounded-lg p-5">
          <div className="text-sm font-bold text-slate-900 mb-1">
            CHART B: SIMULASI KOMPONEN PENGURANG KERUGIAN (BAR)
          </div>
          <div className="text-xs text-slate-500 mb-6">
            (Dari total EAD, apa yang menyelamatkan bank?)
          </div>

          <div className="relative pl-8 pr-6 pb-6 mt-4 flex gap-10">
            {/* Chart Grid and Bars */}
            <div className="relative w-[65%] shrink-0">
              {/* Custom Horizontal Range Bars Grid */}
              <div className="absolute top-0 bottom-0 left-0 w-px bg-slate-300"></div>
              <div className="absolute top-0 bottom-0 left-[25%] w-px bg-slate-200"></div>
              <div className="absolute top-0 bottom-0 left-[50%] w-px bg-slate-200"></div>
              <div className="absolute top-0 bottom-0 left-[75%] w-px bg-slate-200"></div>
              <div className="absolute top-0 bottom-0 right-0 w-px bg-slate-200"></div>

              <div className="flex flex-col justify-between h-56 pt-2 pb-2">
                {/* Bar 4 (Top) - Cash Recovery */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">4</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadVal > 0 ? '100%' : '0%' }}>
                    {/* Left: Blue (EAD) */}
                    <div className="h-full rounded-l-sm" style={{ width: '50%', backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}></div>
                    {/* Right: Yellow (Pengurang) */}
                    {cashW1 > 0 && (
                      <div className="h-full" style={{ width: `${cashW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}></div>
                    )}
                    {/* Right: Red (Selisih) */}
                    {cashW2 > 0 && (
                      <div className="h-full rounded-r-sm" style={{ width: `${cashW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}></div>
                    )}
                  </div>
                </div>

                {/* Bar 3 - Collateral Recovery */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">3</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadVal > 0 ? '100%' : '0%' }}>
                    <div className="h-full rounded-l-sm" style={{ width: '50%', backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}></div>
                    {colW1 > 0 && (
                      <div className="h-full" style={{ width: `${colW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}></div>
                    )}
                    {colW2 > 0 && (
                      <div className="h-full rounded-r-sm" style={{ width: `${colW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}></div>
                    )}
                  </div>
                </div>

                {/* Bar 2 - Asuransi */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">2</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadVal > 0 ? '100%' : '0%' }}>
                    <div className="h-full rounded-l-sm" style={{ width: '50%', backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}></div>
                    {asurW1 > 0 && (
                      <div className="h-full" style={{ width: `${asurW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}></div>
                    )}
                    {asurW2 > 0 && (
                      <div className="h-full rounded-r-sm" style={{ width: `${asurW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}></div>
                    )}
                  </div>
                </div>

                {/* Bar 1 (Bottom) - Direct Cost */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">1</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadVal > 0 ? '100%' : '0%' }}>
                    <div className="h-full rounded-l-sm" style={{ width: '50%', backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}></div>
                    {costW1 > 0 && (
                      <div className="h-full" style={{ width: `${costW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}></div>
                    )}
                    {costW2 > 0 && (
                      <div className="h-full rounded-r-sm" style={{ width: `${costW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}></div>
                    )}
                  </div>
                </div>

                {/* Zero Line */}
                <div className="relative h-6 flex items-center z-10">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">0</div>
                </div>
              </div>

              {/* X Axis Labels */}
              <div className="absolute -bottom-6 left-0 right-0 flex justify-between text-xs font-medium text-slate-500">
                <span className="-ml-1">{formatValue(0)}</span>
                <span className="-ml-1 text-center">{formatValue(eadVal * 0.5)}</span>
                <span className="-ml-1 text-center">{formatValue(eadVal)}</span>
                <span className="-ml-1 text-center">{formatValue(eadVal * 1.5)}</span>
                <span className="-ml-1 text-right">{formatValue(eadVal * 2)}</span>
              </div>

              {/* Y Axis Label */}
              <div className="absolute -left-10 top-1/2 -rotate-90 origin-center text-xs font-bold text-slate-400 whitespace-nowrap -translate-x-4">
                Nominal
              </div>
            </div>

            {/* Labels Area */}
            <div className="flex-1 flex flex-col justify-between h-56 pt-2 pb-2">
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 truncate">
                Cash Recovery (Proyeksi Cicilan)
              </div>
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 truncate">
                Collateral Recovery (Jual Agunan)
              </div>
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 truncate">
                Service Provider (Klaim Asuransi)
              </div>
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 whitespace-normal leading-tight">
                Direct Cost & Haircut (Beban/Diskon)
              </div>
              {/* Spacer for 0 line */}
              <div className="h-6"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Actionable Watchlist */}
      <h3 className="text-sm font-bold text-slate-800 mb-3 tracking-wide mt-8">
        ACTIONABLE WATCHLIST - TOP PROJECTED LGD (S1 & S2)
      </h3>
      <div className="bg-white border border-slate-300 shadow-sm rounded-lg overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center">
          <span className="text-sm font-bold text-slate-800">
            TABLE C: FASILITAS S1/S2 DENGAN PROYEKSI LGD TERTINGGI
          </span>
          <span className="text-xs text-slate-500 ml-2 font-medium">
            (RISIKO KERUGIAN ABSOLUT TERBESAR JIKA DEFAULT)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-100 text-xs font-bold text-slate-600 border-b border-slate-300">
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
            <tbody className="divide-y divide-slate-100">
              {currentTableData.map((row, idx) => (
                <tr
                  key={idx}
                  className={`hover:bg-slate-50 transition-colors ${row.isAlert ? 'text-rose-600' : 'text-slate-700'}`}
                >
                  <td className="px-4 py-3 font-mono text-slate-500">{row.cif}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{row.nama}</td>
                  <td className="px-4 py-3">{row.deskripsi}</td>
                  <td className="px-4 py-3 font-mono">{row.ead}</td>
                  <td className="px-4 py-3 text-slate-600">{row.metode}</td>
                  <td className="px-4 py-3 font-semibold">
                    <div className="flex items-center gap-1.5">
                      <span>{row.proyeksi}</span>
                      {row.isAlert && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-semibold">{row.status}</span>
                  </td>
                </tr>
              ))}
              {initialWatchlistData.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500 italic">
                    Tidak ada data fasilitias S1/S2 untuk filter yang dipilih
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex justify-between items-center bg-slate-50">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors text-sm"
            >
              Sebelumnya
            </button>
            <span className="text-sm font-medium text-slate-500">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors text-sm"
            >
              Selanjutnya
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
