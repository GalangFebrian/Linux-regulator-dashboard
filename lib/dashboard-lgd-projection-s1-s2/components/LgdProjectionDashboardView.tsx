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
  Search,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { LgdProjectionFilterData, WatchlistItem, DonutChartsData, ChartBData, ExecutiveSummaryData } from "@/lib/dashboard-lgd-projection-s1-s2/services/lgdProjectionDb.service";

const FLAG_MAP: Record<string, string> = {
  "CASH RECOVERY": "CASH+RECOVERY",
  "COLLATERAL RECOVERY": "COLLATERAL+RECOVERY",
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

export default function LgdProjectionDashboardView({
  initialData,
  initialWatchlistData,
  initialDonutData,
  initialChartBData,
  initialExecutiveSummaryData,
  initialTheme
}: {
  initialData: LgdProjectionFilterData,
  initialWatchlistData: WatchlistItem[],
  initialDonutData: DonutChartsData,
  initialChartBData: ChartBData,
  initialExecutiveSummaryData: ExecutiveSummaryData,
  initialTheme?: DashboardTheme | null
}) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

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

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 10;

  // Filter Watchlist Data based on search query
  const filteredWatchlistData = React.useMemo(() => {
    if (!searchQuery) return initialWatchlistData;
    const lowerQuery = searchQuery.toLowerCase();
    return initialWatchlistData.filter(
      (item) =>
        item.cif.toLowerCase().includes(lowerQuery) ||
        item.nomorRekening.toLowerCase().includes(lowerQuery)
    );
  }, [initialWatchlistData, searchQuery]);

  // Reset page when data or search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [filteredWatchlistData]);

  const totalPages = Math.ceil(filteredWatchlistData.length / itemsPerPage);
  const currentTableData = filteredWatchlistData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Chart B calculations
  const eadVal = initialChartBData?.ead || 0;
  const eadCashVal = initialChartBData?.eadCashRecovery || 0;
  const eadColVal = initialChartBData?.eadCollateralRecovery || 0;
  const eadAsurVal = initialChartBData?.eadServiceProvider || 0;

  const totalBar4 = eadCashVal + (initialChartBData?.cashRecovery || 0) + (initialChartBData?.selisihCashRecovery || 0);
  const totalBar3 = eadColVal + (initialChartBData?.collateralRecovery || 0) + (initialChartBData?.selisihCollateralRecovery || 0);
  const totalBar2 = eadAsurVal + (initialChartBData?.nominalAsuransi || 0) + (initialChartBData?.selisihAsuransi || 0);
  const totalBar1 = eadVal + (initialChartBData?.directCostHaircut || 0) + (initialChartBData?.selisihDcHaircut || 0);

  const maxScale = Math.max(totalBar4, totalBar3, totalBar2, totalBar1) || 1000;

  const getWidth = (val: number) => {
    if (!val || val === 0) return 0;
    return Math.min(100, Math.max(0, (val / maxScale) * 100));
  };

  const eadW = getWidth(initialChartBData?.ead || 0);
  const eadCashW = getWidth(eadCashVal);
  const eadColW = getWidth(eadColVal);
  const eadAsurW = getWidth(eadAsurVal);

  const cashW1 = getWidth(initialChartBData?.cashRecovery || 0);
  const cashW2 = getWidth(initialChartBData?.selisihCashRecovery || 0);

  const colW1 = getWidth(initialChartBData?.collateralRecovery || 0);
  const colW2 = getWidth(initialChartBData?.selisihCollateralRecovery || 0);

  const asurW1 = getWidth(initialChartBData?.nominalAsuransi || 0);
  const asurW2 = getWidth(initialChartBData?.selisihAsuransi || 0);

  const costW1 = getWidth(initialChartBData?.directCostHaircut || 0);
  const costW2 = getWidth(initialChartBData?.selisihDcHaircut || 0);

  const formatValue = (val: number) => {
    if (val >= 1_000_000_000_000) return (val / 1_000_000_000_000).toFixed(2).replace('.', ',') + " T";
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(2).replace('.', ',') + " M";
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(2).replace('.', ',') + " Jt";
    return val.toLocaleString('id-ID');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-4 sm:p-6 font-sans">
      {/* HEADER PANEL */}
      <div className="mb-6 rounded-sm shadow-sm" style={{ backgroundColor: (initialData as any).theme?.color_bg_header || '#144c20' }}>
        <div className="flex flex-col border-b border-white/20" style={{ padding: '12px 16px' }}>
          <h1 className="text-sm md:text-lg font-bold uppercase tracking-wider" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>{initialData.namaBank} | ECL INTEGRATION HUB</h1>
          <h2 className="text-lg md:text-2xl font-bold mt-1.5" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>LGD Projection & Recovery Framework</h2>
          <p className="text-xs font-medium uppercase tracking-wider mt-0.5" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>
            MASTER DASHBOARD: FORWARD-LOOKING LGD KPI
          </p>
        </div>

        <div className="flex flex-wrap gap-8 text-sm px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Posisi Data:</span>
            <input
              type="date"
              className="bg-white border border-slate-300 rounded px-3 py-1 text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 cursor-pointer w-40"
              value={selectedDate}
              onChange={(e) => handleFilterChange(selectedAkad, e.target.value)}
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Akad:</span>
            <select
              className="bg-white border border-slate-300 rounded px-3 py-1 text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 w-48 cursor-pointer"
              value={selectedAkad}
              onChange={(e) => handleFilterChange(e.target.value, selectedDate)}
            >
              {initialData.akadList.map((akad, idx) => (
                <option key={idx} value={akad.sandi}>{akad.keterangan}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Cabang:</span>
            <select className="bg-white border border-slate-300 rounded px-3 py-1 text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 w-64" disabled>
              <option>ALL CABANG</option>
            </select>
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
              TOTAL EAD DEFAULT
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
              PROJECTED LGD
            </div>
            <div className="text-2xl font-bold text-emerald-700">{(initialExecutiveSummaryData?.projectedAvgLgd || 0).toFixed(2).replace('.', ',')}%</div>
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
            (Alokasi portofolio terhadap pendekatan PSAK 413)
          </div>
          <div className="grid grid-cols-2 gap-4">
            {/* Donut 1: METODE LGD */}
            <div className="flex flex-col items-center">
              <div className="flex flex-row items-center w-full justify-center">
                <div className="w-40 h-40 relative shrink-0">
                  {initialDonutData.metodeLgd.length === 0 || initialDonutData.metodeLgd.every(d => d.value === 0) ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-[110px] h-[110px] rounded-full border-[16px] border-slate-200"></div>
                    </div>
                  ) : (
                    <PieChart width={160} height={160}>
                      <Pie
                        data={[...initialDonutData.metodeLgd]}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        stroke="none"
                        paddingAngle={2}
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {initialDonutData.metodeLgd.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.fill}
                            onClick={() =>
                              router.push(`/report/laporan-lgdagunan?tanggalmulai=${selectedDate}&tanggalselesai=${selectedDate}&flags=FINAL`)
                            }
                            // onClick={() => window.open(`http://192.168.100.27:3000/report/laporan-lgdagunan?tanggalmulai=${selectedDate}&tanggalselesai=${selectedDate}&flags=FINAL`, '_blank')}
                            style={{ cursor: 'pointer' }}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}
                        itemStyle={{ color: '#1e293b' }}
                        wrapperStyle={{ zIndex: 50 }}
                      />
                    </PieChart>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-[10px] font-bold text-slate-700 text-center leading-tight">
                      METODE<br />LGD
                    </span>
                  </div>
                  <div className="absolute inset-0 rounded-full shadow-[inset_0_0_15px_rgba(0,0,0,0.1)] pointer-events-none"></div>
                </div>
                <div className="flex flex-col gap-1 ml-4 justify-center">
                  {initialDonutData.metodeLgd.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 mt-1">
                      <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: item.fill, minWidth: '12px', minHeight: '12px' }}></div>
                      <span className="font-bold text-slate-700 text-[10px]">[{item.value}%]</span>
                      <span className="font-semibold text-slate-600 text-[10px]">{item.name}</span>
                    </div>
                  ))}
                  {initialDonutData.metodeLgd.length === 0 && (
                    <div className="text-[10px] text-slate-500 italic">Data tidak tersedia</div>
                  )}
                </div>
              </div>
            </div>

            {/* Donut 2: KOMPONEN PENGURANG KERUGIAN */}
            <div className="flex flex-col items-center border-l border-slate-200">
              <div className="flex flex-row items-center w-full justify-center">
                <div className="w-40 h-40 relative shrink-0">
                  {initialDonutData.komponenPengurang.length === 0 || initialDonutData.komponenPengurang.every(d => d.value === 0) ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-[110px] h-[110px] rounded-full border-[16px] border-slate-200"></div>
                    </div>
                  ) : (
                    <PieChart width={160} height={160}>
                      <Pie
                        data={[...initialDonutData.komponenPengurang]}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        stroke="none"
                        paddingAngle={2}
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {initialDonutData.komponenPengurang.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.fill}
                            onClick={() => {
                              const flag = FLAG_MAP[entry.name];
                              if (flag) {
                                router.push(
                                  `/report/laporan-lgdagunan?tanggalmulai=${selectedDate}&tanggalselesai=${selectedDate}&flags=${flag}`
                                );
                              }
                            }}
                            style={{ cursor: FLAG_MAP[entry.name] ? 'pointer' : 'default' }}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}
                        itemStyle={{ color: '#1e293b' }}
                        wrapperStyle={{ zIndex: 50 }}
                      />
                    </PieChart>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-[9px] font-bold text-slate-700 text-center leading-tight px-1">
                      KOMPONEN<br />PENGURANG<br />KERUGIAN
                    </span>
                  </div>
                  <div className="absolute inset-0 rounded-full shadow-[inset_0_0_15px_rgba(0,0,0,0.1)] pointer-events-none"></div>
                </div>
                <div className="flex flex-col gap-1 ml-4 justify-center">
                  {initialDonutData.komponenPengurang.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 mt-1">
                      <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: item.fill, minWidth: '12px', minHeight: '12px' }}></div>
                      <span className="font-bold text-slate-700 text-[10px]">[{item.value}%]</span>
                      <span className="font-semibold text-slate-600 text-[10px]">{item.name}</span>
                    </div>
                  ))}
                  {initialDonutData.komponenPengurang.length === 0 && (
                    <div className="text-[10px] text-slate-500 italic">Data tidak tersedia</div>
                  )}
                </div>
              </div>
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

              <div className="flex flex-col justify-between h-40 pt-2 pb-2">
                {/* Bar 3 (Top) - Cash Recovery */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">3</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadCashVal > 0 ? '100%' : '0%' }}>
                    {/* Left: Blue (EAD) */}
                    <div className="h-full rounded-l-sm flex items-center justify-center overflow-hidden" style={{ width: `${eadCashW}%`, backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}>
                      <span className="text-[10px] font-semibold text-sky-800 whitespace-nowrap px-1">{formatValue(eadCashVal)}</span>
                    </div>
                    {/* Right: Yellow (Pengurang) */}
                    {cashW1 > 0 && (
                      <div className="h-full flex items-center justify-center overflow-hidden" style={{ width: `${cashW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}>
                        <span className="text-[10px] font-semibold text-yellow-800 whitespace-nowrap px-1">{formatValue(initialChartBData?.cashRecovery || 0)}</span>
                      </div>
                    )}
                    {/* Right: Red (Selisih) */}
                    {cashW2 > 0 && (
                      <div className="h-full rounded-r-sm flex items-center justify-center overflow-hidden" style={{ width: `${cashW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}>
                        <span className="text-[10px] font-semibold text-rose-800 whitespace-nowrap px-1">{formatValue(initialChartBData?.selisihCashRecovery || 0)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bar 2 - Collateral Recovery */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">2</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadColVal > 0 ? '100%' : '0%' }}>
                    <div className="h-full rounded-l-sm flex items-center justify-center overflow-hidden" style={{ width: `${eadColW}%`, backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}>
                      <span className="text-[10px] font-semibold text-sky-800 whitespace-nowrap px-1">{formatValue(eadColVal)}</span>
                    </div>
                    {colW1 > 0 && (
                      <div className="h-full flex items-center justify-center overflow-hidden" style={{ width: `${colW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}>
                        <span className="text-[10px] font-semibold text-yellow-800 whitespace-nowrap px-1">{formatValue(initialChartBData?.collateralRecovery || 0)}</span>
                      </div>
                    )}
                    {colW2 > 0 && (
                      <div className="h-full rounded-r-sm flex items-center justify-center overflow-hidden" style={{ width: `${colW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}>
                        <span className="text-[10px] font-semibold text-rose-800 whitespace-nowrap px-1">{formatValue(initialChartBData?.selisihCollateralRecovery || 0)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bar 1 - Asuransi */}
                <div className="relative h-7 flex items-center z-10 group">
                  <div className="absolute -left-6 text-sm text-slate-600 font-bold">1</div>
                  <div className="relative h-5 rounded-sm flex w-full" style={{ width: eadAsurVal > 0 ? '100%' : '0%' }}>
                    <div className="h-full rounded-l-sm flex items-center justify-center overflow-hidden" style={{ width: `${eadAsurW}%`, backgroundColor: 'rgba(14, 165, 233, 0.15)', border: '1px solid #0284c7', boxShadow: '0 0 4px rgba(14, 165, 233, 0.2)' }}>
                      <span className="text-[10px] font-semibold text-sky-800 whitespace-nowrap px-1">{formatValue(eadAsurVal)}</span>
                    </div>
                    {asurW1 > 0 && (
                      <div className="h-full flex items-center justify-center overflow-hidden" style={{ width: `${asurW1}%`, backgroundColor: 'rgba(234, 179, 8, 0.15)', borderTop: '1px solid #ca8a04', borderBottom: '1px solid #ca8a04', borderRight: '1px solid #ca8a04', boxShadow: '0 0 4px rgba(234, 179, 8, 0.2)' }}>
                        <span className="text-[10px] font-semibold text-yellow-800 whitespace-nowrap px-1">{formatValue(initialChartBData?.nominalAsuransi || 0)}</span>
                      </div>
                    )}
                    {asurW2 > 0 && (
                      <div className="h-full rounded-r-sm flex items-center justify-center overflow-hidden" style={{ width: `${asurW2}%`, backgroundColor: 'rgba(244, 63, 94, 0.15)', borderTop: '1px solid #e11d48', borderBottom: '1px solid #e11d48', borderRight: '1px solid #e11d48', boxShadow: '0 0 4px rgba(244, 63, 94, 0.2)' }}>
                        <span className="text-[10px] font-semibold text-rose-800 whitespace-nowrap px-1">{formatValue(initialChartBData?.selisihAsuransi || 0)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* X Axis Labels Removed as requested */}

              {/* Y Axis Label */}
              <div className="absolute -left-10 top-1/2 -rotate-90 origin-center text-xs font-bold text-slate-400 whitespace-nowrap -translate-x-4">
                Nominal
              </div>
            </div>

            {/* Labels Area */}
            <div className="flex-1 flex flex-col justify-between h-40 pt-2 pb-2">
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 truncate">
                Cash Recovery (Proyeksi Cicilan)
              </div>
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 truncate">
                Collateral Recovery (Jual Agunan)
              </div>
              <div className="flex items-center h-7 text-sm font-medium text-slate-700 truncate">
                Service Provider (Klaim Asuransi)
              </div>
              {/* Direct Cost label removed */}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-2 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm border border-[#0284c7]" style={{ backgroundColor: 'rgba(14, 165, 233, 0.15)' }}></div>
              <span className="text-xs font-semibold text-slate-700">Total EAD</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm border border-[#ca8a04]" style={{ backgroundColor: 'rgba(234, 179, 8, 0.15)' }}></div>
              <span className="text-xs font-semibold text-slate-700">Recovery</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm border border-[#e11d48]" style={{ backgroundColor: 'rgba(244, 63, 94, 0.15)' }}></div>
              <span className="text-xs font-semibold text-slate-700">Loss</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Actionable Watchlist */}
      <h3 className="text-sm font-bold text-slate-800 mb-3 tracking-wide mt-8">
        ACTIONABLE WATCHLIST - TOP PROJECTED LGD
      </h3>
      <div className="bg-white border border-slate-300 shadow-sm rounded-lg overflow-hidden">
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center">
            <span className="text-sm font-bold text-slate-800">
              TABLE C: FASILITAS DENGAN PROYEKSI LGD TERTINGGI
            </span>
            <span className="text-xs text-slate-500 ml-2 font-medium">
              (RISIKO KERUGIAN ABSOLUT TERBESAR JIKA DEFAULT)
            </span>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Cari CIF / No. Rekening..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full md:w-64 pl-10 pr-3 py-1.5 border border-slate-300 rounded-md leading-5 bg-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition-colors"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-100 text-xs font-bold text-slate-600 border-b border-slate-300">
              <tr>
                <th className="px-4 py-3">CIF</th>
                <th className="px-4 py-3">Nomor Rekening</th>
                <th className="px-4 py-3">Segmen</th>
                <th className="px-4 py-3 text-right">Exposure at Default</th>
                <th className="px-4 py-3 text-right">Current Exposure</th>
                <th className="px-4 py-3 text-right">Cash Recovery</th>
                <th className="px-4 py-3 text-right">Collateral Recovery</th>
                <th className="px-4 py-3 text-right">LGD Cash Recovery</th>
                <th className="px-4 py-3 text-right">LGD Collateral Recovery</th>
                <th className="px-4 py-3 text-right">LGD Before Usecured Floor</th>
                <th className="px-4 py-3 text-right">LGD Final</th>
                <th className="px-4 py-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentTableData.map((row, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-slate-50 transition-colors text-slate-700"
                >
                  <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{row.cif}</td>
                  <td className="px-4 py-3 font-mono whitespace-nowrap">{row.nomorRekening}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{row.segmen}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.exposureAtDefault}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.currentExposure}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.cashRecovery}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.collateralRecovery}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.lgdCashRecovery}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.lgdCollateralRecovery}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.lgdBeforeUnsecuredFloor}</td>
                  <td className="px-4 py-3 text-right font-mono whitespace-nowrap">{row.lgdFinal}</td>
                  <td className="px-4 py-3 text-center whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-semibold">{row.status}</span>
                  </td>
                </tr>
              ))}
              {filteredWatchlistData.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-500 italic">
                    Tidak ada data fasilitas untuk filter yang dipilih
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
