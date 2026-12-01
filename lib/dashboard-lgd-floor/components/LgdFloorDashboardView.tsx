"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import type { ReportLgdFloorDashboardData, LgdFloorDashboardItem } from "@/lib/dashboard-lgd-floor/types/lgdFloorDashboard";
import { Lock, AlertTriangle, ShieldAlert } from "lucide-react";

interface Props {
  initialData: ReportLgdFloorDashboardData;
  initialTheme?: DashboardTheme | null;
}

const CustomXAxisTick = ({ x, y, payload }: any) => {
  let lines = [payload.value];
  if (typeof payload.value === 'string') {
    if (payload.value.includes(" - ")) {
      lines = payload.value.split(" - ");
      // add dash back to first part
      lines[0] = lines[0] + " -";
    } else if (payload.value.includes("_") && payload.value.length > 10) {
      const parts = payload.value.split("_");
      if (parts.length > 2) {
        lines = [parts.slice(0, 2).join("_"), parts.slice(2).join("_")];
      } else {
        lines = parts;
      }
    } else if (payload.value.length > 10) {
      lines = payload.value.split(" ");
    }
  }

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={12} textAnchor="middle" fill="#64748b" fontSize={9}>
        {lines.map((line: string, index: number) => (
          <tspan x={0} dy={index === 0 ? 0 : 12} key={index}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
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

export default function LgdFloorDashboardView({ initialData, initialTheme }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [theme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const data: LgdFloorDashboardItem[] = initialData.items || [];
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [segmentFilter, setSegmentFilter] = useState<string>("ALL");

  const [tanggal, setTanggal] = useState<string>(initialData.filters?.tanggal || initialData.snapshotDate || "2025-12-31");
  const [segmen, setSegmen] = useState<string>(initialData.filters?.segmen || "ALL");
  const [akad, setAkad] = useState<string>(initialData.filters?.akad || "ALL");
  const [statusParam, setStatusParam] = useState<string>(initialData.filters?.status || "ALL");
  const [search, setSearch] = useState<string>(initialData.filters?.search || "");

  useEffect(() => {
    setTanggal(initialData.filters?.tanggal || initialData.snapshotDate || "2025-12-31");
    setSegmen(initialData.filters?.segmen || "ALL");
    setAkad(initialData.filters?.akad || "ALL");
    setStatusParam(initialData.filters?.status || "ALL");
    setSearch(initialData.filters?.search || "");
    setStatusFilter("ALL");
    setSegmentFilter("ALL");
  }, [initialData]);

  const applyFilters = (next?: {
    tanggal?: string;
    segmen?: string;
    akad?: string;
    status?: string;
    search?: string;
  }) => {
    const fTanggal = next?.tanggal ?? tanggal;
    const fSegmen = next?.segmen ?? segmen;
    const fAkad = next?.akad ?? akad;
    const fStatus = next?.status ?? statusParam;
    const fSearch = next?.search ?? search;

    const params = new URLSearchParams();
    if (fTanggal) params.set("tanggal", fTanggal);
    if (fSegmen && fSegmen !== "ALL") params.set("segmen", fSegmen);
    if (fAkad && fAkad !== "ALL") params.set("akad", fAkad);
    if (fStatus && fStatus !== "ALL") params.set("status", fStatus);
    if (fSearch.trim()) params.set("search", fSearch.trim());

    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const handleResetFilters = () => {
    setSegmen("ALL");
    setAkad("ALL");
    setStatusParam("ALL");
    setSearch("");
    setStatusFilter("ALL");
    setSegmentFilter("ALL");
    const params = new URLSearchParams();
    if (tanggal) params.set("tanggal", tanggal);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const hasActiveFilter = segmen !== "ALL" || akad !== "ALL" || statusParam !== "ALL" || search.trim() !== "";

  const filteredTableData = React.useMemo(() => {
    let result = data;
    if (statusFilter !== "ALL") {
      result = result.filter(item => item.status === statusFilter);
    }
    if (segmentFilter !== "ALL") {
      result = result.filter(item => item.segmen === segmentFilter);
    }
    return result;
  }, [data, statusFilter, segmentFilter]);

  const formatRupiah = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "decimal",
      minimumFractionDigits: 0, maximumFractionDigits: 0,
    }).format(num);
  };

  const formatPercentage = (num: number) => {
    return `${(num * 100).toFixed(2)}%`;
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("id-ID").format(num);
  };

  const formatDecimal = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const COLORS = ["#00897B", "#E53935"]; // Teal for PASS, Red for FLOORED
  const BAR_COLORS = ["#00897B", "#F59E0B", "#0284C7", "#8B5CF6", "#EC4899"];

  // Calculations
  const flooredItems = data.filter((d) => d.status === "FLOORED");
  const overCollateralizedCount = flooredItems.length;
  const totalFacilities = data.length;
  const totalNegativeLgdAbsorbed = Math.abs(flooredItems.reduce((acc, curr) => acc + curr.lgdMentah, 0));
  const passCount = totalFacilities - overCollateralizedCount;

  // Format absorbed value for metric
  let absorbedValueText = `Rp ${formatRupiah(totalNegativeLgdAbsorbed)}`;
  if (totalNegativeLgdAbsorbed >= 1000000000) {
    absorbedValueText = `Rp ${(totalNegativeLgdAbsorbed / 1000000000).toFixed(1)} Miliar`;
  } else if (totalNegativeLgdAbsorbed >= 1000000) {
    absorbedValueText = `Rp ${(totalNegativeLgdAbsorbed / 1000000).toFixed(1)} Juta`;
  }

  const pieData = [
    { name: "PASS", value: passCount },
    { name: "FLOORED", value: overCollateralizedCount },
  ];

  const segmentDataMap = (initialData.segments || []).reduce((acc: Record<string, { name: string; count: number; absorbed: number }>, segmenName: string) => {
    acc[segmenName] = { name: segmenName, count: 0, absorbed: 0 };
    return acc;
  }, {} as Record<string, { name: string; count: number; absorbed: number }>);

  flooredItems.forEach((curr) => {
    if (!segmentDataMap[curr.segmen]) {
      segmentDataMap[curr.segmen] = { name: curr.segmen, count: 0, absorbed: 0 };
    }
    segmentDataMap[curr.segmen].count += 1;
    segmentDataMap[curr.segmen].absorbed += Math.abs(curr.lgdMentah);
  });

  const barData = Object.values(segmentDataMap);

  return (
    <div className="bg-gradient-to-br from-teal-50 to-indigo-50 min-h-screen p-4">
      <div className="w-full bg-white/40 border border-white rounded-xl shadow-lg overflow-hidden backdrop-blur-sm">

        {/* Header */}
        <div className="mb-6 rounded-sm shadow-sm flex flex-col justify-center" style={{ backgroundColor: (initialData as any).theme?.color_bg_header || '#144c20', padding: '12px 16px' }}>
          <div className="flex flex-col" style={{ padding: '12px 16px' }}>
            <h1 className="text-sm md:text-lg font-bold uppercase tracking-wider" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>{initialData.bankName}</h1>
            <h2 className="text-lg md:text-2xl font-bold mt-1.5" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>DASHBOARD AUDIT LGD FLOOR 0% (ANTI-NEGATIVE LGD)</h2>
            <p className="text-xs font-medium uppercase tracking-wider mt-0.5" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>
              Validasi Kontrol Konservatisme PSAK413
            </p>
          </div>
          <div className="border-t border-white/20 pt-3 mt-1 px-4 pb-2 flex flex-wrap items-end gap-4 text-xs">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold opacity-90" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Posisi Data</span>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => {
                  const val = e.target.value;
                  setTanggal(val);
                  if (val) applyFilters({ tanggal: val });
                }}
                className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold opacity-90" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Segmen</span>
              <select
                value={segmen}
                onChange={(e) => {
                  const val = e.target.value;
                  setSegmen(val);
                  applyFilters({ segmen: val });
                }}
                className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer min-w-[150px]"
              >
                <option value="ALL">ALL SEGMEN</option>
                {(initialData.segments || []).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold opacity-90" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Jenis Akad</span>
              <select
                value={akad}
                onChange={(e) => {
                  const val = e.target.value;
                  setAkad(val);
                  applyFilters({ akad: val });
                }}
                className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer min-w-[180px]"
              >
                <option value="ALL">ALL AKAD</option>
                {(initialData.akadList || []).map((a) => (
                  <option key={a.sandi} value={a.sandi}>{a.keterangan}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold opacity-90" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Status</span>
              <select
                value={statusParam}
                onChange={(e) => {
                  const val = e.target.value;
                  setStatusParam(val);
                  applyFilters({ status: val });
                }}
                className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer min-w-[120px]"
              >
                <option value="ALL">ALL STATUS</option>
                <option value="FLOORED">FLOORED</option>
                <option value="PASS">PASS</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold opacity-90" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Cari CIF / No Fasilitas</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Ketik CIF / No Fasilitas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyFilters({ search });
                  }}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 w-48"
                />
                <button
                  type="button"
                  onClick={() => applyFilters({ search })}
                  className="px-3 py-1.5 rounded font-semibold bg-white/90 text-slate-800 hover:bg-white transition-colors shadow-sm cursor-pointer"
                >
                  Cari
                </button>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 rounded font-semibold bg-red-600/90 text-white hover:bg-red-600 transition-colors shadow-sm cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4">
          <div className="bg-emerald-50/80 border border-emerald-100 p-4 rounded-xl shadow-sm">
            <p className="text-xs font-bold text-slate-600 uppercase">Total Fasilitas Evaluasi:</p>
            <p className="text-3xl font-black text-emerald-800 mt-1">{formatNumber(totalFacilities)}</p>
          </div>
          <div className="bg-white/80 border border-slate-100 p-4 rounded-xl shadow-sm relative overflow-hidden">
            <p className="text-xs font-bold text-slate-600 uppercase">Fasilitas Over-Collateralized Terdeteksi:</p>
            <p className="text-3xl font-black text-red-600 mt-1">{formatNumber(overCollateralizedCount)}</p>
            <div className="absolute right-0 bottom-0 w-40 h-16 opacity-40 pointer-events-none">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={barData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCountRed" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="count" stroke="#dc2626" strokeWidth={3} fillOpacity={1} fill="url(#colorCountRed)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-cyan-50/80 border border-cyan-100 p-4 rounded-xl shadow-sm relative overflow-hidden">
            <p className="text-xs font-bold text-slate-600 uppercase">LGD Negatif Yang Diserap:</p>
            <p className="text-3xl font-black text-teal-700 mt-1">{absorbedValueText}</p>
            <div className="absolute right-0 bottom-0 w-40 h-16 opacity-40 pointer-events-none">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={barData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAbsorbedTeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="absorbed" stroke="#0f766e" strokeWidth={3} fillOpacity={1} fill="url(#colorAbsorbedTeal)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-orange-50/80 border border-orange-100 p-4 rounded-xl shadow-sm flex flex-col justify-between">
            <p className="text-xs font-bold text-slate-600 uppercase">Batas Bawah Sistem LGD (LGD Floor):</p>
            <div className="flex items-center justify-between mt-1">
              <p className="text-3xl font-black text-slate-800">0.00%</p>
              <div className="flex flex-col items-center justify-center bg-slate-500 text-white rounded-md p-1 px-2 shadow-sm">
                <Lock className="w-4 h-4 mb-0.5" />
                <span className="text-[10px] font-bold">LOCKED</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 p-4 pt-0">
          {/* Left Column (Table + Alert) */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
              <div className="bg-slate-50 p-3 border-b border-slate-200 flex justify-between items-center">
                <h2 className="text-sm font-bold text-slate-800 uppercase">Facility-Level Audit Trail: LGD Flooring Intervention</h2>
                <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
                  <span className="flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-slate-400" /> Over-Collateralized</span>
                  <span className="flex items-center gap-1 text-red-600"><AlertTriangle className="w-3.5 h-3.5" /> Floor Intervention</span>
                </div>
              </div>
              <div className="overflow-x-auto max-h-[400px]">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-white bg-[#00695C] sticky top-0 z-10">
                    <tr>
                      <th className="px-3 py-3 font-semibold border-r border-teal-700">No CIF</th>
                      <th className="px-3 py-3 font-semibold border-r border-teal-700">No Fasilitas</th>
                      <th className="px-3 py-3 font-semibold border-r border-teal-700">Segmen</th>
                      <th className="px-3 py-3 font-semibold text-right border-r border-teal-700">EAD (Rp)</th>
                      <th className="px-3 py-3 font-semibold text-right border-r border-teal-700">NRV (Rp)</th>
                      <th className="px-3 py-3 font-semibold text-right border-r border-teal-700">LGD Mentah (Rp)</th>
                      <th className="px-3 py-3 font-semibold text-right border-r border-teal-700">LGD Mentah (%)</th>
                      <th className="px-3 py-3 font-semibold text-center border-r border-teal-700">LGD Final (%)</th>
                      <th className="px-3 py-3 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTableData.slice(0, 100).map((item, idx) => {
                      const isFloored = item.status === "FLOORED";

                      const rowClasses = isFloored
                        ? "bg-[#cc0000] text-white border-b border-red-800/50"
                        : "bg-[#e8f5e9] text-slate-800 border-b border-green-200";

                      return (
                        <tr key={idx} className={rowClasses}>
                          <td className="px-3 py-2 border-r border-white/20">{item.noCif}</td>
                          <td className="px-3 py-2 border-r border-white/20 font-medium">{item.noFasilitas}</td>
                          <td className="px-3 py-2 border-r border-white/20 whitespace-nowrap">{item.segmen}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatNumber(item.ead)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatDecimal(item.nrv)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatDecimal(item.lgdMentah)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatPercentage(item.lgdFinal)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-center font-bold">{formatPercentage(item.persenLgdFinal)}</td>
                          <td className="px-3 py-2 text-center">
                            {isFloored ? (
                              <span className="font-bold tracking-wider">FLOORED</span>
                            ) : (
                              <span className="text-[#00897B] font-bold tracking-wider">PASS</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredTableData.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-slate-500 italic">
                          Tidak ada data yang ditemukan untuk filter ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex gap-4 items-start">
              <div className="mt-1">
                <ShieldAlert className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 uppercase flex items-center gap-2">
                  <span className="text-red-600">RISK MANAGEMENT ALERT</span>
                </h3>
                <p className="text-sm text-slate-600 mt-1">Sistem secara persisten mencegah pengakuan 'Gain on Default' (Raw LGD &lt; 0). Nilai (-{absorbedValueText}) diserap dan dinetralkan, tidak digunakan sebagai pengurang CKPN portofolio lainnya (Strict Conservatism Rule).</p>
              </div>
            </div>
          </div>

          {/* Right Column (Charts) */}
          <div className="flex flex-col gap-4 lg:col-span-1">
            <div className="bg-[#F6F4FA] rounded-2xl shadow-sm border border-purple-100 p-4">
              <h2 className="text-[15px] font-bold text-slate-900 mb-1">Status Distribution</h2>
              <div className="h-[200px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={0}
                      startAngle={90}
                      endAngle={-270}
                      dataKey="value"
                      labelLine={{ strokeWidth: 1 }}
                      label={(props: any) => {
                        const { x, y, cx, name, percent } = props;
                        const isSelected = statusFilter === name;
                        return (
                          <text x={x} y={y} fill={isSelected ? "#000" : "#1e293b"} fontWeight={isSelected ? "bold" : "normal"} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-[11px] font-medium">
                            <tspan x={x} dy="-0.5em">{name}</tspan>
                            <tspan x={x} dy="1.2em">{(percent * 100).toFixed(1)}%</tspan>
                          </text>
                        );
                      }}
                      onClick={(data) => setStatusFilter(prev => prev === data.name ? "ALL" : (data.name as string))}
                      className="cursor-pointer focus:outline-none"
                      style={{ outline: 'none' }}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ outline: "none" }} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: any) => formatNumber(val as number)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-5 text-[11px] font-medium text-slate-800 mt-2">
                <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-[#00897B] rounded-sm"></span> PASS</div>
                <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-[#D84315] rounded-sm"></span> FLOORED</div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex-1">
              <h2 className="text-sm font-bold text-slate-800 mb-4">LGD Negative by Segment</h2>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 15 }}
                    onClick={(state: any) => {
                      if (state && state.activeLabel) {
                        const clickedSegment = state.activeLabel;
                        if (segmentFilter === clickedSegment) {
                          setSegmentFilter("ALL");
                          setStatusFilter("ALL");
                        } else {
                          setSegmentFilter(clickedSegment);
                          setStatusFilter("FLOORED");
                        }
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" interval={0} tick={<CustomXAxisTick />} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(val: any) => formatNumber(val as number)} />
                    <Bar dataKey="count" radius={[2, 2, 0, 0]} activeBar={false} style={{ outline: 'none' }}>
                      {barData.map((entry, index) => {
                        const isSelected = segmentFilter === entry.name;
                        const opacity = segmentFilter === "ALL" || isSelected ? 1 : 0.3;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={BAR_COLORS[index % BAR_COLORS.length]}
                            opacity={opacity}
                            onClick={() => {
                              if (segmentFilter === entry.name) {
                                setSegmentFilter("ALL");
                                setStatusFilter("ALL");
                              } else {
                                setSegmentFilter(entry.name);
                                setStatusFilter("FLOORED");
                              }
                            }}
                            className="cursor-pointer focus:outline-none"
                            style={{ outline: "none" }}
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
