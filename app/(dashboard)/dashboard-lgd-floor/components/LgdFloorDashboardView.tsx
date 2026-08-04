"use client";

import React, { useState } from "react";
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
  ResponsiveContainer
} from "recharts";
import type { ReportLgdFloorDashboardData, LgdFloorDashboardItem } from "../types/lgdFloorDashboard";
import { Lock, AlertTriangle, ShieldAlert } from "lucide-react";

interface Props {
  initialData: ReportLgdFloorDashboardData;
}

export default function LgdFloorDashboardView({ initialData }: Props) {
  const [data] = useState<LgdFloorDashboardItem[]>(initialData.items || []);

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

  const segmentDataMap = flooredItems.reduce((acc: any, curr) => {
    if (!acc[curr.segmen]) {
      acc[curr.segmen] = { name: curr.segmen, count: 0, absorbed: 0 };
    }
    acc[curr.segmen].count += 1;
    acc[curr.segmen].absorbed += Math.abs(curr.lgdMentah);
    return acc;
  }, {});
  
  const barData = Object.values(segmentDataMap);

  return (
    <div className="bg-gradient-to-br from-teal-50 to-indigo-50 min-h-screen p-4">
      <div className="w-full bg-white/40 border border-white rounded-xl shadow-lg overflow-hidden backdrop-blur-sm">
        
        {/* Header */}
        <div className="flex items-center justify-center bg-[#5A125A] p-5 border-b border-white/50">
          <div className="text-center">
            <h1 className="text-2xl font-black text-white uppercase tracking-tight">{initialData.bankName}</h1>
            <p className="text-base font-semibold text-white/80">DASHBOARD AUDIT LGD FLOOR 0% (ANTI-NEGATIVE LGD)</p>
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
            <div className="absolute right-0 bottom-0 w-24 h-12 opacity-50">
               <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="w-full h-full stroke-red-500 fill-none stroke-[3]">
                 <path d="M0 40 Q 20 10, 40 30 T 80 20 T 100 10" />
               </svg>
            </div>
          </div>
          <div className="bg-cyan-50/80 border border-cyan-100 p-4 rounded-xl shadow-sm relative overflow-hidden">
            <p className="text-xs font-bold text-slate-600 uppercase">LGD Negatif Yang Diserap:</p>
            <p className="text-3xl font-black text-teal-700 mt-1">{absorbedValueText}</p>
            <div className="absolute right-0 bottom-0 w-24 h-12 opacity-50">
               <svg viewBox="0 0 100 50" preserveAspectRatio="none" className="w-full h-full stroke-teal-500 fill-none stroke-[3]">
                 <path d="M0 40 Q 20 40, 40 20 T 80 30 T 100 10" />
                 <path d="M85 10 L 100 10 L 100 25" className="stroke-teal-500 fill-none stroke-[3]" />
               </svg>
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4 pt-0">
          {/* Left Column (Table + Alert) */}
          <div className="lg:col-span-2 space-y-4">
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
                      <th className="px-3 py-3 font-semibold text-right border-r border-teal-700">LGD Final (Rp)</th>
                      <th className="px-3 py-3 font-semibold text-center border-r border-teal-700">% LGD Final</th>
                      <th className="px-3 py-3 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.slice(0, 100).map((item, idx) => {
                      const isFloored = item.status === "FLOORED";
                      
                      const rowClasses = isFloored 
                        ? "bg-[#cc0000] text-white border-b border-red-800/50"
                        : "bg-[#e8f5e9] text-slate-800 border-b border-green-200";

                      return (
                        <tr key={idx} className={rowClasses}>
                          <td className="px-3 py-2 border-r border-white/20">{item.noCif}</td>
                          <td className="px-3 py-2 border-r border-white/20 font-medium">{item.noFasilitas}</td>
                          <td className="px-3 py-2 border-r border-white/20">{item.segmen}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatNumber(item.ead)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatNumber(item.nrv)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{formatNumber(item.lgdMentah)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-right">{isFloored ? 0 : formatNumber(item.lgdFinal)}</td>
                          <td className="px-3 py-2 border-r border-white/20 text-center font-bold">{isFloored ? "0.00%" : formatPercentage(item.persenLgdFinal)}</td>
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
                <p className="text-sm text-slate-600 mt-1">Sistem secara otomatis mendeduksi <strong className="text-slate-800">LGD negatif</strong> (Gain on Default) menjadi 0.00% berdasarkan prinsip konservatisme. (Strict Conservatism Rule)</p>
              </div>
            </div>
          </div>

          {/* Right Column (Charts) */}
          <div className="flex flex-col gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <h2 className="text-sm font-bold text-slate-800 mb-2">Status Distribution</h2>
              <div className="h-[200px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => formatNumber(val)} />
                  </PieChart>
                </ResponsiveContainer>
                
                {totalFacilities > 0 && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col justify-between">
                    <div className="text-xs font-bold text-teal-700">
                      PASS<br/>{((passCount / totalFacilities) * 100).toFixed(1)}%
                    </div>
                    <div className="text-xs font-bold text-red-600 text-right mt-auto">
                      FLOORED<br/>{((overCollateralizedCount / totalFacilities) * 100).toFixed(1)}%
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-center gap-4 text-xs font-bold mt-2">
                <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#00897B] rounded-sm"></span> PASS</div>
                <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-[#E53935] rounded-sm"></span> FLOORED</div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex-1">
              <h2 className="text-sm font-bold text-slate-800 mb-4">LGD Negative by Segment</h2>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(val: number) => formatNumber(val)} />
                    <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                      {barData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                      ))}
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
