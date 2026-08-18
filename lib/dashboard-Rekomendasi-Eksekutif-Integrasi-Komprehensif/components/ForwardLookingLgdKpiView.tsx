"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardForwardLookingLgdKpiData, RiskQuadrantData } from "../types/forwardLookingLgdKpi";
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
  PieChart, Pie, Cell, BarChart, Bar, Legend, TooltipProps
} from 'recharts';
import { Filter } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
};

const formatPercent = (value: number) => {
  return (value * 100).toFixed(2) + "%";
};

const formatCompactCurrency = (value: number) => {
  if (value >= 1_000_000_000_000) {
    return `Rp ${(value / 1_000_000_000_000).toFixed(1)}T`;
  } else if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1)}M`;
  } else if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1)}Jt`;
  } else if (value >= 1_000) {
    return `Rp ${(value / 1_000).toFixed(0)}Rb`;
  }
  return `Rp ${value}`;
};

const CustomScatterTooltip = ({ active, payload }: TooltipProps<any, any>) => {
  if (active && payload && payload.length) {
    const data: RiskQuadrantData = payload[0].payload;
    return (
      <div className="bg-white p-3 border border-slate-200 shadow-md rounded text-sm font-mono">
        <p className="font-bold text-slate-800 mb-1">{data.namaNasabah} (CIF: {data.cif})</p>
        <p className="text-slate-600">EAD: <span className="font-bold">{formatCurrency(data.ultimateEad)}</span></p>
        <p className="text-slate-600">PD: <span className="font-bold">{formatPercent(data.pd)}</span></p>
        <p className="text-slate-600">LGD: <span className="font-bold">{formatPercent(data.lgd)}</span></p>
        <p className={`mt-2 font-bold ${data.pd > 0.1 && data.lgd > 0.5 ? 'text-red-600' : 'text-green-600'}`}>
          {data.riskQuadrant}
        </p>
      </div>
    );
  }
  return null;
};

export default function ForwardLookingLgdKpiView({ initialData }: { initialData: DashboardForwardLookingLgdKpiData }) {
  const { meta, summary, scatterData, stageData, akadData, cifDetails } = initialData;
  const router = useRouter();

  // Filter States
  const [filterPeriode, setFilterPeriode] = useState(meta.periode || "2025-12-31");
  const [filterSegmen, setFilterSegmen] = useState(meta.segmen || "ALL SEGMEN");
  const [filterAkad, setFilterAkad] = useState(meta.jenisAkad || "ALL AKAD");

  // Pagination & Quadrant State
  const [selectedQuadrant, setSelectedQuadrant] = useState<RiskQuadrantData | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleApplyFilters = () => {
    // Build query params
    const params = new URLSearchParams();
    if (filterPeriode) params.set('periode', filterPeriode);
    if (filterSegmen) params.set('segmen', filterSegmen);
    if (filterAkad) params.set('akad', filterAkad);

    router.push(`?${params.toString()}`);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedQuadrant]);

  const filteredCifDetails = cifDetails.filter(c => !selectedQuadrant || c.cif === selectedQuadrant.cif);
  const totalPages = Math.ceil(filteredCifDetails.length / itemsPerPage);
  const currentTableData = filteredCifDetails.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  return (
    <div className="bg-gray-100 min-h-screen w-full md:p-4 font-sans">
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-md">

        {/* Header */}
        <div className="px-4 md:px-8 py-4 mb-6" style={{ backgroundColor: '#114224' }}>
          <div className="flex flex-col gap-4">
            <div className="text-white text-sm md:text-base font-bold tracking-wide">
              {meta.namaBank || "PT. BANK JABAR BANTEN SYARIAH"} | ECL INTEGRATION HUB <span className="font-medium ml-1" style={{ color: '#20c997' }}>Dashboard Master Executive: ECL / CKPN Framework (PSAK 413 Syariah)</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-2">
                <span className="text-white text-sm">Posisi Data:</span>
                <input
                  type="date"
                  className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none w-[140px]"
                  value={filterPeriode}
                  onChange={(e) => setFilterPeriode(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white text-sm">SEGMEN</span>
                <select
                  className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none min-w-[140px]"
                  value={filterSegmen}
                  onChange={(e) => setFilterSegmen(e.target.value)}
                >
                  <option value="ALL SEGMEN">ALL SEGMEN</option>
                  {meta.listSegmen && meta.listSegmen.map((segmen, idx) => (
                    <option key={idx} value={segmen.id}>{segmen.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white text-sm">JENIS AKAD</span>
                <select
                  className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none min-w-[140px]"
                  value={filterAkad}
                  onChange={(e) => setFilterAkad(e.target.value)}
                >
                  <option value="ALL AKAD">ALL AKAD</option>
                  {meta.listAkad && meta.listAkad.map((akad, idx) => (
                    <option key={idx} value={akad.id}>{akad.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white text-sm">CABANG</span>
                <select className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none min-w-[140px]" disabled>
                  <option>ALL CABANG</option>
                </select>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={handleApplyFilters}
                  className="bg-[#20c997] hover:bg-[#19a57b] text-white px-4 py-1 rounded text-sm font-bold shadow transition-colors"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Executive Summary */}
        <div className="mx-4 md:mx-8 mb-8">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-l-[4px] border-[#00875A] pl-3 mb-4">
            SECTION 1: EXECUTIVE SUMMARY (KPI UTAMA KONSOLIDASI)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border-t-4 border-t-blue-600 border-l border-r border-b border-slate-200 shadow-sm p-5 flex flex-col justify-center items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Total CKPN Absolut</span>
              <span className="text-2xl lg:text-3xl font-black text-blue-900">{formatCurrency(summary.totalCkpn)}</span>
            </div>
            <div className="bg-white border-t-4 border-t-emerald-600 border-l border-r border-b border-slate-200 shadow-sm p-5 flex flex-col justify-center items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Ultimate Consolidated EAD</span>
              <span className="text-2xl lg:text-3xl font-black text-emerald-900">{formatCurrency(summary.totalUltimateEad)}</span>
            </div>
            <div className="bg-white border-t-4 border-t-amber-500 border-l border-r border-b border-slate-200 shadow-sm p-5 flex flex-col justify-center items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Expected Loss Coverage</span>
              <span className="text-2xl lg:text-3xl font-black text-amber-900">{formatPercent(summary.expectedLossCoverageRatio)}</span>
              <span className="text-[10px] text-slate-400 mt-1">(Total CKPN / EAD)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div className="bg-slate-50 border border-slate-200 shadow-sm p-4 text-center">
              <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Average PD (PIT) Portfolio</span>
              <span className="text-xl font-bold text-slate-800">{formatPercent(summary.averagePd)}</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 shadow-sm p-4 text-center">
              <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Projected Avg LGD (Weighted)</span>
              <span className="text-xl font-bold text-slate-800">{formatPercent(summary.projectedAvgLgd)}</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 shadow-sm p-4 text-center">
              <span className="text-xs font-bold text-slate-500 uppercase block mb-1">SICR Contagion Impact</span>
              <span className="text-xl font-bold text-red-700">{formatCurrency(summary.sicrContagionImpact)}</span>
            </div>
          </div>
        </div>

        {/* Section 2: Managerial View */}
        <div className="mx-4 md:mx-8 mb-8">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-l-[4px] border-[#00875A] pl-3 mb-4">
            SECTION 2: MANAGERIAL VIEW (RISK-ADJUSTED CONCENTRATION & DRILL-DOWN)
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="bg-white border border-slate-200 shadow-sm p-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase mb-4 text-center border-b border-slate-100 pb-2">
                SCATTER PLOT: Risk-Adjusted Concentration
              </h3>
              <p className="text-xs text-slate-500 text-center mb-2 italic">
                🔴 Kuadran Bahaya (PD &gt; 10% &amp; LGD &gt; 50%) - Klik titik untuk detail
              </p>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" dataKey="pd" name="PD" unit="" domain={[0, 1.1]} tickFormatter={(val) => `${(val * 100).toFixed(0)}%`} label={{ value: 'PD (%)', position: 'insideBottom', offset: -10 }} />
                    <YAxis type="number" dataKey="lgd" name="LGD" unit="" domain={[0, 1.1]} tickFormatter={(val) => `${(val * 100).toFixed(0)}%`} label={{ value: 'LGD (%)', angle: -90, position: 'insideLeft' }} />
                    <ZAxis type="number" dataKey="ultimateEad" range={[100, 1000]} name="EAD" />
                    <Tooltip content={<CustomScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                    <ReferenceLine x={0.10} stroke="red" strokeDasharray="3 3" label={{ position: 'top', value: 'Threshold PD 10%', fill: 'red', fontSize: 10 }} />
                    <ReferenceLine y={0.50} stroke="red" strokeDasharray="3 3" label={{ position: 'right', value: 'Threshold LGD 50%', fill: 'red', fontSize: 10 }} />
                    <Scatter
                      name="Aman"
                      data={scatterData.filter(d => !(d.pd > 0.1 && d.lgd > 0.5))}
                      fill="#10B981"
                      onClick={(e) => setSelectedQuadrant(e.payload)}
                      className="cursor-pointer"
                    />
                    <Scatter
                      name="Bahaya"
                      data={scatterData.filter(d => (d.pd > 0.1 && d.lgd > 0.5))}
                      fill="#EF4444"
                      onClick={(e) => setSelectedQuadrant(e.payload)}
                      className="cursor-pointer"
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div className="bg-white border border-slate-200 shadow-sm p-4 flex-1">
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-4 text-center border-b border-slate-100 pb-2">
                  DONUT CHART: Kontribusi CKPN per Stage
                </h3>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stageData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="ckpn"
                        nameKey="stage"
                      >
                        {stageData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200 shadow-sm p-4 flex-1">
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-4 text-center border-b border-slate-100 pb-2">
                  BAR CHART: Kontribusi CKPN per Akad Syariah
                </h3>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={akadData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="akad" tick={{ fontSize: 10 }} />
                      <YAxis tickFormatter={(val) => formatCompactCurrency(val)} tick={{ fontSize: 10 }} width={75} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Bar dataKey="ckpn" fill="#0EA5E9" name="CKPN (Rp)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Operational View */}
        <div className="mx-4 md:mx-8 mb-8" id="master-cif">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-l-[4px] border-[#00875A] pl-3 mb-4">
            SECTION 3: OPERATIONAL / ANALYST VIEW (MASTER CIF DRILL-THROUGH)
          </h2>

          {selectedQuadrant && (
            <div className="mb-4 bg-yellow-50 border border-yellow-200 p-3 rounded flex justify-between items-center">
              <span className="text-xs font-bold text-yellow-800">
                Menampilkan detail dari klik diagram: {selectedQuadrant.namaNasabah}
              </span>
              <button
                onClick={() => setSelectedQuadrant(null)}
                className="text-xs bg-white border border-yellow-300 px-3 py-1 rounded text-yellow-800 hover:bg-yellow-100 font-bold"
              >
                Reset
              </button>
            </div>
          )}

          <div className="bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead>
                  <tr className="bg-[#1E293B] text-white">
                    <th className="p-3 border-b border-slate-600 font-semibold text-center w-16">CIF</th>
                    <th className="p-3 border-b border-slate-600 font-semibold">Nama Nasabah</th>
                    <th className="p-3 border-b border-slate-600 font-semibold text-right">Ultimate EAD (Rp)</th>
                    <th className="p-3 border-b border-slate-600 font-semibold text-center w-20">PD (%)</th>
                    <th className="p-3 border-b border-slate-600 font-semibold text-center w-20">LGD (%)</th>
                    <th className="p-3 border-b border-slate-600 font-semibold text-right">CKPN (Rp)</th>
                    <th className="p-3 border-b border-slate-600 font-semibold">Alasan Pindah S2</th>
                  </tr>
                </thead>
                <tbody>
                  {currentTableData.map((item, idx) => (
                    <tr key={idx} className={`border-b border-slate-200 hover:bg-slate-50 ${item.pd > 0.1 && item.lgd > 0.5 ? 'bg-red-50/30' : ''}`}>
                      <td className="p-3 text-center font-mono text-slate-500">{item.cif}</td>
                      <td className="p-3 font-bold text-slate-700">{item.namaNasabah}</td>
                      <td className="p-3 text-right font-mono text-blue-700">{formatCurrency(item.ultimateEad)}</td>
                      <td className="p-3 text-center font-mono font-bold text-amber-700">{formatPercent(item.pd)}</td>
                      <td className="p-3 text-center font-mono font-bold text-rose-700">{formatPercent(item.lgd)}</td>
                      <td className="p-3 text-right font-mono font-bold text-slate-800">{formatCurrency(item.ckpn)}</td>
                      <td className="p-3 text-slate-600 italic">{item.alasanPindahS2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center p-4 bg-slate-50 border-t border-slate-200">
                <div className="text-xs text-slate-500">
                  Menampilkan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredCifDetails.length)} dari {filteredCifDetails.length} data
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 bg-white border border-slate-300 rounded text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Sebelumnya
                  </button>
                  <span className="text-xs font-bold text-slate-600 px-2 py-1">
                    Hal {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 bg-white border border-slate-300 rounded text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Selanjutnya
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
