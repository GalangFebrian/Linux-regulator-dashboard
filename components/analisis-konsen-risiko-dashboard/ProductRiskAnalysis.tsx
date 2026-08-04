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

interface ProductItem {
  name: string;
  value: number;
  color: string;
  amount: string;
}

interface Props {
  items: ProductItem[];
  totalEcl: string;
  trendData: any[];
  insights?: string[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    function formatValue(val: number, name: string) {
      if (Math.abs(val) >= 1_000_000_000) {
        return `${(val / 1_000_000_000).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M`;
      }
      if (Math.abs(val) >= 1_000_000) {
        return `${(val / 1_000_000).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} JT`;
      }
      // Jika nilainya kecil (kemungkinan persentase untuk Pie Chart)
      if (val < 100 && (name.includes('%') || !name.includes('Trend'))) {
        return `${val.toFixed(2)}%`;
      }
      return val.toLocaleString("id-ID");
    }

    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg ring-1 ring-black/5">
        <p className="mb-1 text-xs font-semibold text-slate-700">{label || payload[0].name}</p>
        <div className="flex flex-col gap-1">
          {payload.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center gap-2">
              <span
                className="block h-2 w-2 rounded-full"
                style={{ backgroundColor: item.fill || item.color }}
              />
              <p className="text-[11px] font-medium text-slate-600">
                {item.name}: {typeof item.value === 'number' ? formatValue(item.value, item.name) : item.value}
                {item.payload.amount && item.name !== 'Trend' ? ` | ${item.payload.amount}` : ""}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const CustomProductLegend = ({ payload }: any) => {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2">
      {payload.map((entry: any, index: number) => (
        <li key={`item-${index}`} className="flex items-center">
          <span
            className="inline-block w-3 h-3 rounded-full mr-1"
            style={{ backgroundColor: entry.color }}
          />
          <span className="font-bold text-black text-sm">
            {entry.value}
          </span>
        </li>
      ))}
    </ul>
  );
};

export default function ProductRiskAnalysis({ items, totalEcl, trendData, insights }: Props) {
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

  const productKeys = trendData.length > 0 
    ? Array.from(new Set(trendData.flatMap(d => Object.keys(d)))).filter(k => k !== 'month')
    : [];

  const colors = ["#34d399", "#f87171", "#60a5fa", "#fbbf24", "#a78bfa", "#f472b6", "#2dd4bf", "#94a3b8"];

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm" suppressHydrationWarning>
      <div className="mb-6 border-b pb-4">
        <h2 className="text-lg font-bold text-slate-800">Analisis Risiko Produk</h2>
        <div className="flex justify-between items-end">
          <div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* LEFT: DOUGHNUT CHART */}
        <div className="flex flex-col items-center min-w-0">
          <div className="mb-4 w-full flex justify-between items-center px-2">
             <div className="flex items-center text-emerald-600 font-bold text-[10px] bg-emerald-50 px-2 py-1 rounded-full">
                <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 10.293a1 1 0 010 1.414l-6 6a1 1 0 01-1.414 0l-6-6a1 1 0 111.414-1.414L9 14.586V3a1 1 0 012 0v11.586l4.293-4.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                Stable Risk
             </div>
             <div className="text-center text-sm font-bold text-slate-800">
               Kontribusi ECL
             </div>
             <div className="flex items-center text-rose-600 font-bold text-[10px] bg-rose-50 px-2 py-1 rounded-full">
                <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3.293 9.707a1 1 0 010-1.414l6-6a1 1 0 011.414 0l6 6a1 1 0 01-1.414 1.414L11 5.414V17a1 1 0 11-2 0V5.414L4.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                High Volatility
             </div>
          </div>

          <div className="mt-2 h-[200px] w-full relative">
            <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Total ECL</span>
                <span className="text-sm font-bold text-slate-700">{totalEcl}</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {items.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-0 w-full">
            <CustomProductLegend payload={items.map(item => ({ value: item.name, color: item.color }))} />
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {items.slice(0, 4).map((item, idx) => (
              <div key={idx} className="text-xs font-medium text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <span className="font-bold">{item.name}</span>: <span className="text-sm font-bold" style={{ color: item.color }}>{item.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: LINE CHART */}
        <div className="flex flex-col items-center border-l border-slate-100 pl-8 min-w-0">
          <div className="mb-4 text-center text-sm font-bold text-slate-800">
            Tren ECL per Produk (6 Bulan Terakhir)
          </div>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                                <YAxis
                                  tick={{ fontSize: 12, fontWeight: 'bold' }}
                                  axisLine={false}
                                  tickLine={false}
                                  tickFormatter={(value) => {
                    if (value === 0) return '0';
                    if (Math.abs(value) >= 1_000_000_000) { // Billions
                        return `${(value / 1_000_000_000).toFixed(1)} M`;
                    }
                    if (Math.abs(value) >= 1_000_000) { // Millions
                        return `${(value / 1_000_000).toFixed(1)} JT`;
                    }
                    return value.toLocaleString('id-ID'); // Default for smaller numbers
                  }}
                                />                <Tooltip content={<CustomTooltip />} />
                {productKeys.map((key, idx) => (
                  <Line 
                    key={key}
                    name={key} 
                    type="monotone" 
                    dataKey={key} 
                    stroke={colors[idx % colors.length]} 
                    strokeWidth={2} 
                    dot={{ r: 4, fill: colors[idx % colors.length], strokeWidth: 2 }} 
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 w-full">
            <CustomProductLegend payload={productKeys.map((key, idx) => ({ value: key, color: colors[idx % colors.length] }))} />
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
          <div className="text-xs font-bold text-red-800 uppercase tracking-wide">Peringatan Wawasan & Kepala Manajemen Risiko</div>
          <div className="mt-2 text-sm leading-relaxed text-slate-800 space-y-2">
             {insights && insights.length > 0 ? (
               insights.map((msg, i) => (
                 <p key={i} className="flex items-start gap-2">
                   <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-400" />
                   {msg}
                 </p>
               ))
             ) : (
               <p>Tidak ada volatilitas produk yang signifikan melampaui ambang batas bulan ini.</p>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
