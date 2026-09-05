"use client";

import React, { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Label,
  LabelList,
} from "recharts";
import { Building2, AlertTriangle } from "lucide-react";
import { LgdRecoveryDashboardData } from "../types/rincianRecoveryLgdDb";

const formatCurrency = (value: number) => {
  const absValue = Math.abs(value);
  if (absValue >= 1_000_000_000_000) {
    return `Rp ${(value / 1_000_000_000_000).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} T`;
  } else if (absValue >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} M`;
  } else if (absValue >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} JT`;
  }
  return `Rp ${new Intl.NumberFormat("id-ID", { style: "decimal" }).format(value)}`;
};

const formatCurrencyFull = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const renderCustomizedLabel = (props: any) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent, index, payload, x, y } = props;
  const RADIAN = Math.PI / 180;
  
  // Inside label position
  const radiusInside = innerRadius + (outerRadius - innerRadius) * 0.5;
  const xInside = cx + radiusInside * Math.cos(-midAngle * RADIAN);
  const yInside = cy + radiusInside * Math.sin(-midAngle * RADIAN);

  // Offset the outside text slightly away from the line end
  const textX = x + (x > cx ? 8 : -8);

  return (
    <g>
      {/* Inside percentage */}
      <text x={xInside} y={yInside} fill={index === 0 ? "#1f4e5a" : "white"} textAnchor="middle" dominantBaseline="central" className="text-[11px] font-bold">
        {`${(percent * 100).toFixed(1)}%`}
      </text>
      
      {/* Outside text */}
      <text x={textX} y={y - 8} fill="#1e293b" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs font-bold">
        {payload.name}
      </text>
      <text x={textX} y={y + 8} fill="#334155" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="text-xs">
        {formatCurrency(payload.value)}
      </text>
    </g>
  );
};

export default function RincianKomponenRecoveryLgdView({
  data,
}: {
  data: LgdRecoveryDashboardData;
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

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(data.tableData.length / itemsPerPage);
  
  const currentTableData = data.tableData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  
  const handlePrev = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };
  
  const handleNext = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  return (
    <div className="w-full min-h-screen bg-[#e8ecef] p-4 font-sans text-slate-800">
      <div className="w-full bg-[#e8ecef] space-y-4">

        {/* Header Section */}
        <div className="rounded-md px-6 py-4 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
             style={{ backgroundColor: data.theme?.color_bg_header || '#287397', color: data.theme?.color_text_primary || '#ffffff' }}>
          <div>
            <p className="text-sm font-bold uppercase tracking-widest mb-1">
              {data.meta.bankName || "PT BANK NTB SYARIAH"}
            </p>
            <h1 className="text-xl font-bold uppercase tracking-wide mb-1">
              CORE RISK ENGINE | FIXED REPORT OPERASIONAL: RINCIAN KOMPONEN RECOVERY LGD (RIIL MUAMALAH)
            </h1>
          </div>
          {data.meta.tanggalPosisiData && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold opacity-90">Posisi Data:</span>
              <div className="flex items-center bg-white text-slate-800 px-2 py-1 rounded text-sm font-bold shadow-inner">
                <input 
                  type="date"
                  value={data.meta.tanggalPosisiData}
                  onChange={handleDateChange}
                  className="bg-transparent outline-none cursor-pointer w-full text-slate-800"
                />
              </div>
            </div>
          )}
        </div>


        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#1f4e5a] text-white rounded-md p-4 text-center shadow-md flex flex-col justify-center items-center h-[90px]">
            <p className="text-sm font-bold uppercase tracking-wider mb-1">Total Stage 2 EAD</p>
            <p className="text-2xl font-bold">{formatCurrency(data.summary.totalStage2Ead)}</p>
          </div>
          <div className="bg-[#21888e] text-white rounded-md p-4 text-center shadow-md flex flex-col justify-center items-center h-[90px]">
            <p className="text-sm font-bold uppercase tracking-wider mb-1">Average Recovery Rate</p>
            <p className="text-2xl font-bold">approx. {data.summary.averageRecoveryRate}%</p>
          </div>
          <div className="bg-[#1f4e5a] text-white rounded-md p-4 text-center shadow-md flex flex-col justify-center items-center h-[90px]">
            <p className="text-sm font-bold uppercase tracking-wider mb-1">Total Direct Costs</p>
            <p className="text-2xl font-bold">{formatCurrency(data.summary.totalDirectCosts)}</p>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Waterfall Chart */}
          <div className="bg-white rounded-md p-4 shadow-md lg:col-span-2 border border-slate-200">
            <h3 className="text-center font-bold text-slate-800 uppercase text-sm mb-6 tracking-wide">
              COLLATERAL RECOVERY WATERFALL CHART (STAGE 2)
            </h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.waterfallData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#334155', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    formatter={(value: any, name: any, props: any) => {
                      return [formatCurrency(props.payload.value), "Value"];
                    }}
                  />
                  {/* The visible bar block using range [bottom, top] */}
                  <Bar dataKey="range">
                    <LabelList
                      dataKey="value"
                      position="top"
                      formatter={(value: any) => formatCurrency(value as number)}
                      style={{ fontSize: '10px', fontWeight: 'bold', fill: '#334155' }}
                    />
                    {data.waterfallData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Chart */}
          <div className="bg-white rounded-md p-4 shadow-md lg:col-span-1 border border-slate-200 flex flex-col">
            <h3 className="text-center font-bold text-slate-800 uppercase text-sm mb-2 tracking-wide">
              KOMPOSISI TOTAL RECOVERY (SUMBER DANA)
            </h3>
            <div className="flex-grow flex items-center justify-center relative min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={105}
                    dataKey="value"
                    stroke="none"
                    labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}
                    label={renderCustomizedLabel}
                  >
                    {data.donutData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? "#8ab4bc" : "#1f4e5a"} />
                    ))}
                    <Label
                      content={({ viewBox }) => {
                        const { cx, cy } = viewBox as any;
                        return (
                          <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central">
                            <tspan x={cx} y={cy - 10} className="text-[10px] font-bold fill-slate-500">TOTAL NET</tspan>
                            <tspan x={cx} y={cy + 5} className="text-[10px] font-bold fill-slate-500">RECOVERY:</tspan>
                            <tspan x={cx} y={cy + 22} className="text-xs font-black fill-slate-800">{formatCurrency(data.donutData.reduce((acc, curr) => acc + curr.value, 0))}</tspan>
                          </text>
                        );
                      }}
                    />
                  </Pie>
                  <Tooltip formatter={(value: any) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>

            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-[#cbd5e1] p-1 rounded-md shadow-md mt-4 border border-slate-300">
          <div className="bg-[#21888e] py-2 text-center text-white font-bold text-sm tracking-wide rounded-t-sm">
            RINGKASAN RECOVERY LGD (STAGE 2)
          </div>
          <div className="overflow-x-auto bg-white rounded-b-sm">
            <table className="w-full text-center text-sm border-collapse">
              <thead>
                <tr className="bg-[#1f4e5a] text-white border-b border-white">
                  <th className="py-2 px-4 font-bold border-r border-white">No. Fasilitas</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Akad</th>
                  <th className="py-2 px-4 font-bold border-r border-white">EAD Macet</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Cash Recovery</th>
                  <th className="py-2 px-4 font-bold border-r border-white">Net Agunan</th>
                  <th className="py-2 px-4 font-bold">Total Net Recovery</th>
                </tr>
              </thead>
              <tbody>
                {currentTableData.map((row, idx) => (
                  <tr key={idx} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-[#f1f5f9]'} text-slate-800 font-bold border-b border-slate-200`}>
                    <td className="py-2 px-4 text-left">{row.noFasilitas}</td>
                    <td className="py-2 px-4 text-left">{row.akad}</td>
                    <td className="py-2 px-4 text-right">{formatCurrencyFull(row.eadMacet)}</td>
                    <td className="py-2 px-4 text-right">{formatCurrencyFull(row.cashRecovery)}</td>
                    <td className="py-2 px-4 text-right">{formatCurrencyFull(row.netAgunan)}</td>
                    <td className="py-2 px-4 text-right">{formatCurrencyFull(row.totalNetRecovery)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-white rounded-b-sm">
              <span className="text-sm font-semibold text-slate-600">
                Menampilkan {data.tableData.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, data.tableData.length)} dari {data.tableData.length} data
              </span>
              <div className="flex gap-2">
                <button 
                  onClick={handlePrev}
                  disabled={currentPage === 1}
                  className="px-4 py-1.5 text-sm font-bold bg-[#1f4e5a] hover:bg-[#163a43] text-white rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Sebelumnya
                </button>
                <button 
                  onClick={handleNext}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="px-4 py-1.5 text-sm font-bold bg-[#1f4e5a] hover:bg-[#163a43] text-white rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Audit Note Footer */}
        <div className="mt-4 bg-[#f8fafc] border border-slate-300 rounded-md p-5 flex items-start gap-4 shadow-sm">
          <AlertTriangle className="text-slate-800 flex-shrink-0 mt-1" size={28} strokeWidth={2} />
          <p className="text-base md:text-lg text-slate-800 font-medium leading-relaxed">
            <span className="font-bold text-red-600">* CATATAN AUDIT:</span> Laporan ini murni memproses fasilitas gagal bayar di Stage 2. Seluruh komponen pemulihan didasarkan pada penerimaan kas riil dan likuidasi agunan tanpa perhitungan diskonto (bunga/riba) fiktif.
          </p>
        </div>

      </div>
    </div>
  );
}
