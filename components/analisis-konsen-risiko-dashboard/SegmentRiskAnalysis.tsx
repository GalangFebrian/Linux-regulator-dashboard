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
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useEffect, useState } from "react";

interface SegmentItem {
  name: string;
  value: number;
  color: string;
  amount: string;
}

interface Props {
  items: SegmentItem[];
  totalEcl: string;
  trendData: any[];
  insights?: string[];
  colorMap: { [key: string]: string };
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg ring-1 ring-black/5">
        <p className="mb-1 text-xs font-semibold text-slate-700">{label || payload[0].name}</p>
        <div className="flex flex-col gap-1">
          {payload.map((item: any, idx: number) => {
            const dataIndex = item.dataKey.replace('val', '');
            const realName = item.payload[`name${dataIndex}`] || item.name;
            return (
              <div key={idx} className="flex items-center gap-2">
                <span
                  className="block h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.fill || item.color }}
                />
                <p className="text-[11px] font-medium text-slate-600">
                  {realName}: {typeof item.value === 'number' ? `${item.value.toFixed(2)}%` : item.value}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

const CustomSegmentLegend = ({ payload }: any) => {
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

export default function SegmentRiskAnalysis({ items, totalEcl, trendData, insights, colorMap }: Props) {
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

  // Ambil semua segmen unik yang pernah muncul di tren untuk ditampilkan di Legend
  const allSegmentsInTrend = Array.from(new Set(
    trendData.flatMap(d => [d.name0, d.name1, d.name2].filter(Boolean))
  )).sort();

  const legendPayload = allSegmentsInTrend.map(name => ({
    value: name,
    color: colorMap[name.split(' ')[0]] || '#94a3b8',
    type: 'circle'
  }));

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm" suppressHydrationWarning>
      <div className="mb-6 border-b pb-4">
        <h2 className="text-lg font-bold text-slate-800">Analisis Risiko Segmen</h2>
        <div className="flex justify-between items-end">
          <div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* GRAFIK 1: DOUGHNUT */}
        <div className="flex flex-col items-center min-w-0">
          <div className="mb-2 text-center text-sm font-bold text-slate-800">
            Kontribusi ECL per Segmen
          </div>
          <div className="mt-1 h-[220px] w-full relative">
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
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
          {/* Legend dipindah ke luar agar tidak menabrak chart */}
          <div className="mt-0 w-full">
            <CustomSegmentLegend payload={items.map(item => ({ value: item.name, color: item.color }))} />
          </div>
        </div>

        {/* GRAFIK 2: MULTI BAR + LINE CHART */}
        <div className="flex flex-col items-center border-l border-slate-100 pl-8 min-w-0">
          <div className="mb-4 text-center text-sm font-bold text-slate-800">
            Tren ECL Segmen Teratas (%)
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fontWeight: 'bold' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                
                {[0, 1, 2].map((idx) => (
                  <Bar
                    key={idx}
                    dataKey={`val${idx}`}
                    radius={[2, 2, 0, 0]} 
                    barSize={12}
                  >
                    {trendData.map((entry, entryIdx) => (
                      <Cell key={`cell-${entryIdx}`} fill={entry[`color${idx}`] || '#94a3b8'} />
                    ))}
                  </Bar>
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          {/* Legend dipindah ke luar agar tidak menabrak sumbu X */}
          <div className="mt-2 w-full">
            <CustomSegmentLegend payload={legendPayload} />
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
              <p>Tidak ada indikasi risiko konsentrasi segmen yang melampaui ambang batas bulan ini.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
