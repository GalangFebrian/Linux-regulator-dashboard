"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useEffect, useState } from "react";

const productData = [
  { name: "Murabahah", value: 65, color: "#34d399", amount: "Rp 268 M" },
  { name: "Musyarakah", value: 35, color: "#f87171", amount: "Rp 144 M" },
];

const trendData = [
  { month: "Sep", Murabahah: 40, Musyarakah: 30 },
  { month: "Oct", Murabahah: 45, Musyarakah: 35 },
  { month: "Nov", Murabahah: 50, Musyarakah: 60 },
  { month: "Dec", Murabahah: 60, Musyarakah: 80 },
  { month: "Jan", Murabahah: 80, Musyarakah: 150 },
  { month: "Feb", Murabahah: 110, Musyarakah: 280 },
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

export default function ProductRiskAnalysis() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="rounded-xl border bg-white p-6 shadow-sm h-[500px] flex items-center justify-center">
        <div className="animate-pulse text-slate-400 text-xs text-center">
           Loading Product Risk Analysis...
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm" suppressHydrationWarning>
      <div className="mb-6 border-b pb-4">
        <h2 className="text-lg font-bold text-slate-800">Product Risk Analysis</h2>
        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">PT. Madani Intelsysdata</p>
            <p className="text-[10px] text-slate-400 mt-1">February 6, 2026</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* LEFT: DOUGHNUT CHART */}
        <div className="flex flex-col items-center">
          <div className="mb-4 w-full flex justify-between items-center px-2">
             <div className="flex items-center text-emerald-600 font-bold text-[10px] bg-emerald-50 px-2 py-1 rounded-full">
                <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 10.293a1 1 0 010 1.414l-6 6a1 1 0 01-1.414 0l-6-6a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l4.293-4.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                Stable Risk
             </div>
             <div className="text-center text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
               ECL Contribution
             </div>
             <div className="flex items-center text-rose-600 font-bold text-[10px] bg-rose-50 px-2 py-1 rounded-full">
                <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                High Volatility
             </div>
          </div>

          <div className="h-[200px] w-full relative">
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className="text-[10px] text-slate-400">Total ECL</span>
                <span className="text-sm font-bold text-slate-700">Rp 412 M</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={productData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={0}
                  dataKey="value"
                  stroke="none"
                >
                  {productData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 text-[10px] text-slate-500 text-center bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
             Murabahah: <span className="text-emerald-500 font-bold">65%</span> <span className="mx-2 text-slate-300">|</span> Musyarakah: <span className="text-rose-500 font-bold">35%</span>
          </div>
        </div>

        {/* RIGHT: LINE CHART */}
        <div className="flex flex-col items-center border-l border-slate-100 pl-8">
          <div className="mb-4 text-center text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            ECL Trend by Top 2 Akad (Last 6 Months)
          </div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Line name="Murabahah" type="monotone" dataKey="Murabahah" stroke="#34d399" strokeWidth={2} dot={false} />
                <Line name="Musyarakah" type="monotone" dataKey="Musyarakah" stroke="#f87171" strokeWidth={2} dot={false} />
              </LineChart>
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
          <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
            Portofolio <strong className="text-red-700">Musyarakah</strong> menunjukkan volatilitas yang signifikan dan menjadi pendorong utama kenaikan ECL. Pemantauan ketat dan penilaian ulang parameter diperlukan. Batas eksposur baru untuk produk Musyarakah sangat direkomendasikan.
          </p>
        </div>
      </div>
    </div>
  );
}