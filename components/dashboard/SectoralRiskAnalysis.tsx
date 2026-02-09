"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useEffect, useState } from "react";

const segmentData = [
  { name: "Construction", value: 40, color: "#f87171", amount: "Rp 164 M" },
  { name: "Trade", value: 25, color: "#60a5fa", amount: "Rp 102.5 M" },
  { name: "Manufacturing", value: 15, color: "#34d399", amount: "Rp 61.5 M" },
  { name: "Services", value: 10, color: "#fbbf24", amount: "Rp 41 M" },
  { name: "Agriculture", value: 5, color: "#a78bfa", amount: "Rp 20.5 M" },
  { name: "Others", value: 5, color: "#94a3b8", amount: "Rp 20.5 M" },
];

const trendData = [
  { month: "Nov", Construction: 2, Trade: 1.5, Manufacturing: 1, total: 2 },
  { month: "Dec", Construction: 3, Trade: 2, Manufacturing: 1.2, total: 3.5 },
  { month: "Jan", Construction: 5, Trade: 3, Manufacturing: 2, total: 6 },
  { month: "Feb", Construction: 12, Trade: 4.5, Manufacturing: 2.5, total: 13 },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg ring-1 ring-black/5">
        <p className="mb-1 text-xs font-semibold text-slate-700">{payload[0].name || label}</p>
        <div className="flex flex-col gap-1">
          {payload.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center gap-2">
              <span
                className="block h-2 w-2 rounded-full"
                style={{ backgroundColor: item.fill || item.color }}
              />
              <p className="text-[11px] font-medium text-slate-600">
                {item.name}: {item.value}% {item.payload.amount ? `| ${item.payload.amount}` : ""}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function SectoralRiskAnalysis() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="rounded-xl border bg-white p-6 shadow-sm h-[500px] flex items-center justify-center">
        <div className="animate-pulse text-slate-400 text-xs text-center">
           Loading Segment Risk Analysis...
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm" suppressHydrationWarning>
      <div className="mb-6 border-b pb-4">
        <h2 className="text-lg font-bold text-slate-800">Segment Risk Analysis</h2>
        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">PT. Madani Intelsysdata</p>
            <p className="text-[10px] text-slate-400 mt-1">Created on February 6, 2026</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* GRAFIK 1: DOUGHNUT */}
        <div className="flex flex-col items-center">
          <div className="mb-2 text-center text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            ECL Contribution by Segment
          </div>
          <div className="h-[250px] w-full relative">
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className="text-xs text-slate-400">Total ECL</span>
                <span className="text-lg font-bold text-slate-700">Rp 410M</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={segmentData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {segmentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" layout="horizontal" verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRAFIK 2: MULTI BAR + LINE CHART */}
        <div className="flex flex-col items-center border-l border-slate-100 pl-8">
          <div className="mb-2 text-center text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            ECL Trend by Segments (%)
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                
                <Bar name="Construction" dataKey="Construction" fill="#f87171" radius={[2, 2, 0, 0]} barSize={12} />
                <Bar name="Trade" dataKey="Trade" fill="#60a5fa" radius={[2, 2, 0, 0]} barSize={12} />
                <Bar name="Manufacturing" dataKey="Manufacturing" fill="#34d399" radius={[2, 2, 0, 0]} barSize={12} />
                
                <Line 
                    name="Risk Trend" 
                    type="monotone" 
                    dataKey="total" 
                    stroke="#f87171" 
                    strokeWidth={2} 
                    dot={{ r: 3, fill: "#f87171" }} 
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      <div className="mt-8 flex items-start gap-4 rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm">
        <div className="mt-1 flex-shrink-0 rounded-full bg-red-100 p-1">
          <svg className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <div>
          <div className="text-xs font-bold text-red-800 uppercase tracking-wide">Peringatan Insight & Head of Risk</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">
            <strong className="text-red-700">Segmen Konstruksi</strong> menjadi pendorong utama kenaikan ECL bulan ini, menyumbang 40% dari total. Peninjauan wajib untuk semua pembiayaan konstruksi dimulai. Diperlukan batas eksposur baru.
          </p>
        </div>
      </div>
    </div>
  );
}