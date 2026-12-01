"use client";

import React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Cell,
  LabelList,
  Label
} from "recharts";
import { DashboardUnsecuredFloorLgdData } from "../types/unsecuredFloorLimitLgd";
import { AlertTriangle } from "lucide-react";

const formatCurrency = (value: number) => {
  const absValue = Math.abs(value);
  if (absValue >= 1_000_000_000_000) {
    return `${(value / 1_000_000_000_000).toFixed(2).replace('.', ',')}T`;
  } else if (absValue >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2).replace('.', ',')}M`;
  } else if (absValue >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2).replace('.', ',')}Jt`;
  }
  return new Intl.NumberFormat("id-ID", { style: "decimal" }).format(value);
};

const formatCurrencyFull = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatPercent = (value: any) => {
  const val = Number(value) || 0;
  return `${(val * 100).toFixed(2).replace('.', ',')}%`;
};

const formatPercentRound = (value: any) => {
  const val = Number(value) || 0;
  return `${(val * 100).toFixed(2).replace('.', ',')}%`;
};

export default function UnsecuredFloorLimitLgdView({
  data,
}: {
  data: DashboardUnsecuredFloorLgdData;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    if (newDate) {
      const params = new URLSearchParams(searchParams.toString());
      params.set("tanggalFilter", newDate);
      router.push(`${pathname}?${params.toString()}`);
    }
  };

  const { meta, data: tableData, theme } = data;

  const totalEadMacet = tableData.reduce((sum, item) => sum + item.totalEadMacet, 0);
  const totalUnsecuredEad = tableData.reduce((sum, item) => sum + item.unsecuredEad, 0);

  const chartData = tableData.map(item => {
    let securedEad = item.totalEadMacet - item.unsecuredEad;
    let unsecuredEad = item.unsecuredEad;
    
    // Prevent negative values if unsecured > total
    if (securedEad < 0) {
      securedEad = 0;
    }
    
    const selisih = Math.max(0, item.totalEadMacet - (securedEad + unsecuredEad));

    return {
      segmen: item.segmen,
      // Stacked Bar Data
      "Secured EAD": securedEad,
      "Selisih EAD": selisih,
      "Unsecured EAD": unsecuredEad,
      // Grouped Bar Data
      "Raw LGD (Unsecured)": item.rawLgd,
      "Final Unsecured LGD": item.finalUnsecuredLgd,
      floorLine: item.unsecuredFloor
    };
  });

  const unsecuredFloorValue = tableData.length > 0 ? tableData[0].unsecuredFloor : 0.5;

  const allLgdValues = tableData.flatMap((item) => [
    item.rawLgd,
    item.finalUnsecuredLgd,
  ]);
  const maxLgdVal = Math.max(unsecuredFloorValue, ...allLgdValues, 0);
  const minLgdVal = Math.min(...allLgdValues, 0);
  const lgdYMax = Math.min(1, Math.max(0.5, Math.ceil((maxLgdVal + 0.1) * 10) / 10));
  const lgdYMin =
    minLgdVal < 0
      ? Math.min(-0.15, Math.floor((minLgdVal - 0.1) * 20) / 20)
      : 0;

  return (
    <div className="w-full min-h-screen bg-[#e8ecef] p-4 font-sans text-slate-800">
      <div className="w-full bg-[#e8ecef] space-y-4">

        {/* Header Section */}
        <div
          className="rounded-md px-6 py-4 shadow-sm flex flex-col justify-center"
          style={{
            backgroundColor: theme?.color_bg_header || '#144c20',
            color: theme?.color_text_primary || '#ffffff'
          }}
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center w-full gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest mb-1">
                {meta.bankName}
              </p>
              <h1 className="text-xl font-bold uppercase tracking-wide mb-1">
                CORE RISK ENGINE | FIXED REPORT
              </h1>
              <h2 className="text-lg font-bold">
                KPI: UNSECURED FLOOR LIMIT LGD (PORTFOLIO MACET)
              </h2>
            </div>
            {meta.tanggalPosisiData && (
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold opacity-90">Posisi Data:</span>
                <div className="flex items-center bg-white text-slate-800 px-2 py-1 rounded text-sm font-bold shadow-inner">
                  <input 
                    type="date"
                    value={meta.tanggalPosisiData}
                    onChange={handleDateChange}
                    className="bg-transparent outline-none cursor-pointer w-full text-slate-800"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#1f4e5a] text-white rounded-md p-4 text-center shadow-md">
            <p className="text-sm font-bold uppercase tracking-wider mb-1">TOTAL EAD MACET</p>
            <p className="text-2xl font-bold">{formatCurrency(totalEadMacet)}</p>
          </div>
          <div className="bg-[#1f4e5a] text-white rounded-md p-4 text-center shadow-md">
            <p className="text-sm font-bold uppercase tracking-wider mb-1">TOTAL UNSECURED EAD</p>
            <p className="text-2xl font-bold">{formatCurrency(totalUnsecuredEad)}</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Stacked Bar Chart */}
          <div className="bg-white rounded-md p-4 shadow-md border border-slate-200">
            <div className="bg-[#1f4e5a] text-white text-center py-2 rounded-sm font-bold text-sm mb-4">
              KOMPOSISI EAD MACET: SECURED VS UNSECURED
            </div>
            <p className="text-center text-sm mb-4 text-slate-600">Total EAD Macet (Total {formatCurrency(totalEadMacet)})</p>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="segmen" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip formatter={(value: any) => formatCurrency(value)} cursor={{ fill: 'transparent' }} />
                  <Legend iconType="square" wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Unsecured EAD" stackId="a" fill="#1e3a8a">
                    <LabelList dataKey="Unsecured EAD" position="center" formatter={(v: any) => v > 0 ? formatCurrency(v) : ''} fill="#ffffff" fontSize={11} fontWeight="bold" />
                  </Bar>
                  <Bar dataKey="Selisih EAD" stackId="a" fill="#0d9488">
                    <LabelList dataKey="Selisih EAD" position="center" formatter={(v: any) => v > 0 ? formatCurrency(v) : ''} fill="#ffffff" fontSize={11} fontWeight="bold" />
                  </Bar>
                  <Bar dataKey="Secured EAD" stackId="a" fill="#93c5fd">
                    <LabelList dataKey="Secured EAD" position="center" formatter={(v: any) => v > 0 ? formatCurrency(v) : ''} fill="#1e293b" fontSize={11} fontWeight="bold" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Grouped Bar Chart */}
          <div className="bg-white rounded-md p-4 shadow-md border border-slate-200">
            <div className="bg-[#1f4e5a] text-white text-center py-2 rounded-sm font-bold text-sm mb-4">
              PERBANDINGAN RAW LGD VS FINAL UNSECURED LGD (DENGAN FLOOR)
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 28, right: 30, left: 20, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="segmen" tick={{ fontSize: 12, fill: '#334155' }} tickMargin={10} axisLine={false} tickLine={false} />
                  <YAxis hide domain={[lgdYMin, lgdYMax]} />
                  <Tooltip formatter={(value: any, name: any) => name === 'floorLine' ? formatPercentRound(value) : formatPercentRound(value)} cursor={{ fill: 'transparent' }} />
                  <Legend iconType="square" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  {lgdYMin < 0 && <ReferenceLine y={0} stroke="#cbd5e1" />}
                  <ReferenceLine y={unsecuredFloorValue} stroke="#ef4444" strokeDasharray="3 3">
                    <Label value={`Unsecured Floor: ${formatPercent(unsecuredFloorValue)}`} position="insideBottomRight" offset={6} fill="#ef4444" fontSize={11} fontWeight="bold" />
                  </ReferenceLine>
                  <Bar dataKey="Raw LGD (Unsecured)" fill="#6ee7b7" minPointSize={1}>
                    <LabelList dataKey="Raw LGD (Unsecured)" position="top" formatter={(v: any) => formatPercentRound(v)} fill="#334155" fontSize={11} fontWeight="bold" />
                  </Bar>
                  <Bar dataKey="Final Unsecured LGD" fill="#0f766e" minPointSize={1}>
                    <LabelList dataKey="Final Unsecured LGD" position="top" formatter={(v: any) => formatPercentRound(v)} fill="#334155" fontSize={11} fontWeight="bold" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-[#cbd5e1] p-1 rounded-md shadow-md mt-4 border border-slate-300">
          <div className="bg-[#1f4e5a] py-2 text-center text-white font-bold text-sm tracking-wide rounded-t-sm">
            RINGKASAN KPI LGD (VALID)
          </div>
          <div className="overflow-x-auto bg-white rounded-b-sm">
            <table className="w-full text-center text-sm border-collapse">
              <thead>
                <tr className="bg-[#1f4e5a] text-white border-b border-white">
                  <th className="py-2 px-4 font-bold border-r border-white text-left">Segmen</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Total EAD Macet</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Unsecured EAD</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Raw LGD (Unsecured)</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Unsecured Floor</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Final Unsecured LGD</th>
                  <th className="py-2 px-4 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {tableData.map((row, idx) => (
                  <tr key={idx} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f1f5f9]'} text-slate-800 font-bold border-b border-slate-200`}>
                    <td className="py-2 px-4 text-left">{row.segmen}</td>
                    <td className="py-2 px-4 text-right">{formatCurrencyFull(row.totalEadMacet)}</td>
                    <td className="py-2 px-4 text-right">{formatCurrencyFull(row.unsecuredEad)}</td>
                    <td className="py-2 px-4 text-right">{formatPercent(row.rawLgd)}</td>
                    <td className="py-2 px-4 text-right">{formatPercent(row.unsecuredFloor)}</td>
                    <td className="py-2 px-4 text-right">{formatPercent(row.finalUnsecuredLgd)}</td>
                    <td className="py-2 px-4">{row.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 bg-[#f8fafc] border border-slate-300 rounded-md p-4 flex items-start gap-4 shadow-sm">
          <AlertTriangle className="text-slate-800 flex-shrink-0 mt-1" size={24} strokeWidth={2} />
          <p className="text-sm text-slate-800 font-medium leading-relaxed">
            <span className="font-bold">* CATATAN AUDIT EKSEKUTIF:</span> Seluruh fasilitas dikunci pada Stage 2. Nilai Baki Debet (EAD) macet total telah dipecah oleh sistem menjadi Secured EAD dan Unsecured EAD. Nilai LGD untuk porsi Unsecured secara ketat dibatasi oleh Unsecured Floor demi asas kehati-hatian.
          </p>
        </div>

      </div>
    </div>
  );
}
