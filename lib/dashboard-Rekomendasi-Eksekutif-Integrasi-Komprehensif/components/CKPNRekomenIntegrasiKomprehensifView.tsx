"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { DashboardCKPNRekomenIntegrasiKomprehensifData, RiskQuadrantData } from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/types/ckpnRekomenIntegrasiKomprehensif";
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea,
  PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';
import { Filter, Search } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
};

const formatPercent = (value: number) => {
  return (value * 100).toFixed(2).replace('.', ',') + "%";
};

const formatCompactCurrency = (value: number) => {
  if (value >= 1_000_000_000_000) {
    return `Rp ${(value / 1_000_000_000_000).toFixed(2).replace('.', ',')} T`;
  } else if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  } else if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(2).replace('.', ',')} Jt`;
  } else if (value >= 1_000) {
    return `Rp ${(value / 1_000).toFixed(2).replace('.', ',')} Rb`;
  }
  return `Rp ${value}`;
};

const CustomScatterTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white p-3 border border-slate-200 shadow-md rounded text-sm font-mono">
        <p className="font-bold text-slate-800 mb-1">Agregat Portofolio</p>
        <p className="text-slate-600">Jumlah Fasilitas: <span className="font-bold">{data.count}</span></p>
        <p className="text-slate-600">Total EAD: <span className="font-bold">{formatCurrency(data.ultimateEad)}</span></p>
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

export default function CKPNRekomenIntegrasiKomprehensifView({ initialData, initialTheme }: { initialData: DashboardCKPNRekomenIntegrasiKomprehensifData, initialTheme?: DashboardTheme | null }) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const { meta, summary, scatterData, stageData, akadData, cifDetails } = initialData;
  const router = useRouter();

  // Filter States
  const [filterPeriode, setFilterPeriode] = useState(meta.periode || "2025-12-31");
  const [filterSegmen, setFilterSegmen] = useState(meta.segmen || "ALL SEGMEN");
  const [filterAkad, setFilterAkad] = useState(meta.jenisAkad || "ALL AKAD");

  // Pagination & Quadrant State
  const [selectedQuadrant, setSelectedQuadrant] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleFilterChange = (key: string, value: string) => {
    // Update local state for immediate feedback
    if (key === 'periode') setFilterPeriode(value);
    if (key === 'segmen') setFilterSegmen(value);
    if (key === 'akad') setFilterAkad(value);

    // Build query params for router push
    const params = new URLSearchParams();
    params.set('periode', key === 'periode' ? value : filterPeriode);
    params.set('segmen', key === 'segmen' ? value : filterSegmen);
    params.set('akad', key === 'akad' ? value : filterAkad);

    router.push(`?${params.toString()}`);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedQuadrant, searchQuery]);

  const groupedScatterData = useMemo(() => {
    const grouped = new Map();
    scatterData.forEach(d => {
      const roundedPd = Number(d.pd.toFixed(4));
      const roundedLgd = Number(d.lgd.toFixed(4));

      const key = `${roundedPd}-${roundedLgd}`;
      if (!grouped.has(key)) {
        grouped.set(key, { ...d, pd: roundedPd, lgd: roundedLgd, count: 1 });
      } else {
        const existing = grouped.get(key);
        existing.ultimateEad += d.ultimateEad;
        existing.count += 1;
      }
    });
    return Array.from(grouped.values());
  }, [scatterData]);

  const filteredCifDetails = useMemo(() => {
    return cifDetails.filter(c => {
      const cPdRounded = Number(c.pd.toFixed(4));
      const cLgdRounded = Number(c.lgd.toFixed(4));
      const matchQuadrant = !selectedQuadrant || (cPdRounded === selectedQuadrant.pd && cLgdRounded === selectedQuadrant.lgd);
      const matchSearch = !searchQuery ||
        (c.cif && c.cif.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (c.namaNasabah && c.namaNasabah.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchQuadrant && matchSearch;
    });
  }, [cifDetails, selectedQuadrant, searchQuery]);

  const totalPages = Math.ceil(filteredCifDetails.length / itemsPerPage);
  const currentTableData = filteredCifDetails.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const PREMIUM_COLORS = ['#10B981', '#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6'];

  const scatterChartMemo = useMemo(() => (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 25, right: 80, bottom: 20, left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
        <XAxis type="number" dataKey="pd" name="PD" unit="" domain={[0, 1.1]} tickFormatter={(val) => `${(val * 100).toFixed(0)}%`} label={{ value: 'PD (%)', position: 'insideBottom', offset: -15, fill: '#64748b', fontSize: 12, fontWeight: 600 }} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} axisLine={{ stroke: '#CBD5E1' }} tickLine={{ stroke: '#CBD5E1' }} />
        <YAxis type="number" dataKey="lgd" name="LGD" unit="" domain={[0, 1.1]} tickFormatter={(val) => `${(val * 100).toFixed(0)}%`} label={{ value: 'LGD (%)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12, fontWeight: 600 }} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} axisLine={{ stroke: '#CBD5E1' }} tickLine={{ stroke: '#CBD5E1' }} />
        <ZAxis type="number" dataKey="ultimateEad" range={[150, 1800]} name="EAD" />
        <Tooltip content={<CustomScatterTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#94A3B8', strokeWidth: 1.5 }} />
        
        {/* Quadrant Shading */}
        <ReferenceArea x1={0.10} x2={1.1} y1={0.50} y2={1.1} fill="#FEE2E2" fillOpacity={0.5} /> {/* Bahaya - Merah */}
        <ReferenceArea x1={0} x2={0.10} y1={0} y2={0.50} fill="#D1FAE5" fillOpacity={0.5} /> {/* Aman - Hijau */}
        <ReferenceArea x1={0.10} x2={1.1} y1={0} y2={0.50} fill="#FEF3C7" fillOpacity={0.3} /> {/* Waspada - Kuning */}
        <ReferenceArea x1={0} x2={0.10} y1={0.50} y2={1.1} fill="#FEF3C7" fillOpacity={0.3} /> {/* Waspada - Kuning */}

        <ReferenceLine x={0.10} stroke="#64748b" strokeDasharray="5 5" label={{ position: 'top', value: 'Threshold PD 10%', fill: '#334155', fontSize: 11, fontWeight: 700 }} />
        <ReferenceLine y={0.50} stroke="#64748b" strokeDasharray="5 5" label={{ position: 'right', value: 'Threshold LGD 50%', fill: '#334155', fontSize: 11, fontWeight: 700 }} />
        <Legend verticalAlign="top" height={40} wrapperStyle={{ fontSize: '12px', fontWeight: 600, color: '#334155' }} />
        
        <Scatter
          name="Aman / Standar"
          data={groupedScatterData.filter(d => !(d.pd > 0.1 && d.lgd > 0.5))}
          fill="#10B981"
          fillOpacity={0.8}
          stroke="#059669"
          strokeWidth={2}
          shape="circle"
          onClick={(e) => setSelectedQuadrant(e.payload)}
          className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
        />
        <Scatter
          name="Kuadran Bahaya (PD>10%, LGD>50%)"
          data={groupedScatterData.filter(d => (d.pd > 0.1 && d.lgd > 0.5))}
          fill="#EF4444"
          fillOpacity={0.8}
          stroke="#DC2626"
          strokeWidth={2}
          shape="triangle"
          onClick={(e) => setSelectedQuadrant(e.payload)}
          className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
        />
      </ScatterChart>
    </ResponsiveContainer>
  ), [groupedScatterData]);

  const donutChartMemo = useMemo(() => (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart margin={{ top: 20, right: 30, left: 30, bottom: 20 }}>
        <Pie
          data={stageData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={85}
          paddingAngle={5}
          stroke="none"
          cornerRadius={6}
          dataKey="ckpn"
          nameKey="stage"
          label={(props: any) => {
            const { cx, cy, midAngle = 0, outerRadius, percent, index } = props;
            const RADIAN = Math.PI / 180;
            const radius = outerRadius * 1.3;
            const x = cx + radius * Math.cos(-midAngle * RADIAN);
            const y = cy + radius * Math.sin(-midAngle * RADIAN);
            return (
              <text 
                x={x} 
                y={y} 
                fill={PREMIUM_COLORS[index % PREMIUM_COLORS.length]} 
                textAnchor={x > cx ? 'start' : 'end'} 
                dominantBaseline="central" 
                fontSize="13" 
                fontWeight="800"
              >
                {`${(percent * 100).toFixed(1)}%`}
              </text>
            );
          }}
          labelLine={{ stroke: '#cbd5e1', strokeWidth: 1.5, strokeDasharray: '3 3' }}
        >
          {stageData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={PREMIUM_COLORS[index % PREMIUM_COLORS.length]} 
              style={{ filter: 'drop-shadow(0px 4px 6px rgba(0,0,0,0.1))' }}
              className="hover:opacity-85 transition-opacity duration-300 cursor-pointer" 
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: any) => formatCurrency(Number(value))}
          contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
          itemStyle={{ color: '#334155', fontWeight: 600 }}
        />
        <Legend 
          wrapperStyle={{ fontSize: '13px', fontWeight: 600, color: '#475569', paddingTop: '15px' }} 
        />
      </PieChart>
    </ResponsiveContainer>
  ), [stageData]);

  const barChartMemo = useMemo(() => (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={akadData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
        <XAxis
          dataKey="akad"
          tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
          axisLine={{ stroke: '#CBD5E1' }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(val) => formatCompactCurrency(val)}
          tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
          width={70}
          axisLine={{ stroke: '#CBD5E1' }}
          tickLine={false}
        />
        <Tooltip
          formatter={(value: any) => formatCurrency(Number(value))}
          contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
          cursor={{ fill: '#F8FAFC' }}
        />
        <Bar
          dataKey="ckpn"
          name="CKPN (Rp)"
          radius={[6, 6, 0, 0]}
          barSize={45}
        >
          {akadData.map((entry, index) => (
            <Cell 
              key={`cell-${index}`} 
              fill={PREMIUM_COLORS[index % PREMIUM_COLORS.length]} 
              className="hover:opacity-85 transition-opacity duration-300 cursor-pointer"
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  ), [akadData]);

  return (
    <div className="bg-gray-100 min-h-screen w-full md:p-4 font-sans">
      <div className="bg-white w-full h-full min-h-screen pb-12 shadow-md">

        {/* Header */}
        <div className="px-4 md:px-8 py-4 mb-6" style={{ backgroundColor: (initialData as any).theme?.color_bg_header || '#144c20' }}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col border-b border-white/20 pb-4">
              <h1 className="text-sm md:text-lg font-bold uppercase tracking-wider" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>{meta.namaBank || "PT. MADANI INTELSYSDATA"}</h1>
              <h2 className="text-lg md:text-2xl font-bold mt-1.5" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Dashboard Master Executive: ECL / CKPN Framework (PSAK 413 Syariah)</h2>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Posisi Data:</span>
                <input
                  type="date"
                  className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none w-[140px]"
                  value={filterPeriode}
                  onChange={(e) => handleFilterChange('periode', e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>SEGMEN</span>
                <select
                  className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none min-w-[140px]"
                  value={filterSegmen}
                  onChange={(e) => handleFilterChange('segmen', e.target.value)}
                >
                  <option value="ALL SEGMEN">ALL SEGMEN</option>
                  {meta.listSegmen && meta.listSegmen.map((segmen, idx) => (
                    <option key={idx} value={segmen.id}>{segmen.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>JENIS AKAD</span>
                <select
                  className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none min-w-[140px]"
                  value={filterAkad}
                  onChange={(e) => handleFilterChange('akad', e.target.value)}
                >
                  <option value="ALL AKAD">ALL AKAD</option>
                  {meta.listAkad && meta.listAkad.map((akad, idx) => (
                    <option key={idx} value={akad.id}>{akad.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>CABANG</span>
                <select className="bg-white px-2 py-1 rounded text-sm text-slate-800 outline-none min-w-[140px]" disabled>
                  <option>ALL CABANG</option>
                </select>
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
              <span className="text-2xl lg:text-3xl font-black text-blue-900">{formatCompactCurrency(summary.totalCkpn)}</span>
            </div>
            <div className="bg-white border-t-4 border-t-emerald-600 border-l border-r border-b border-slate-200 shadow-sm p-5 flex flex-col justify-center items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Ultimate Consolidated EAD</span>
              <span className="text-2xl lg:text-3xl font-black text-emerald-900">{formatCompactCurrency(summary.totalUltimateEad)}</span>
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
              <span className="text-xl font-bold text-red-700">{formatCompactCurrency(summary.sicrContagionImpact)}</span>
            </div>
          </div>
        </div>

        {/* Section 2: Managerial View */}
        <div className="mx-4 md:mx-8 mb-8">
          <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-l-[4px] border-[#00875A] pl-3 mb-4">
            SECTION 2: MANAGERIAL VIEW (RISK-ADJUSTED CONCENTRATION & DRILL-DOWN)
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-md p-5 transition-shadow hover:shadow-lg flex flex-col">
              <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-slate-100 pb-3 mb-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase">
                  SCATTER PLOT: Risk-Adjusted Concentration
                </h3>
                <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded">Klik titik untuk detail</span>
              </div>
              <div className="flex-1 w-full min-h-[320px]">
                {scatterChartMemo}
              </div>
            </div>

            <div className="flex flex-col gap-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-md p-5 transition-shadow hover:shadow-lg flex-1">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-sm font-bold text-slate-800 uppercase">
                    DONUT CHART: Kontribusi CKPN per Stage
                  </h3>
                </div>
                <div className="h-[280px] w-full mt-2">
                  {donutChartMemo}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-md p-5 transition-shadow hover:shadow-lg flex-1">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-sm font-bold text-slate-800 uppercase">
                    BAR CHART: Kontribusi CKPN per Akad Syariah
                  </h3>
                </div>
                <div className="h-[280px] w-full mt-2">
                  {barChartMemo}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Operational View */}
        <div className="mx-4 md:mx-8 mb-8" id="master-cif">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-4 border-l-[4px] border-[#00875A] pl-3 gap-2">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              SECTION 3: OPERATIONAL / ANALYST VIEW (MASTER CIF DRILL-THROUGH)
            </h2>
            <div className="relative">
              <input
                type="text"
                placeholder="Cari CIF atau Nama..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 w-full md:w-64 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:border-[#00875A] focus:ring-1 focus:ring-[#00875A] text-slate-800"
              />
              <Search className="absolute left-2.5 top-2 w-4 h-4 text-slate-400" />
            </div>
          </div>

          {selectedQuadrant && (
            <div className="mb-4 bg-yellow-50 border border-yellow-200 p-3 rounded flex justify-between items-center">
              <span className="text-xs font-bold text-yellow-800">
                Menampilkan detail dari klik diagram (Titik Agregat - PD: {formatPercent(selectedQuadrant.pd)}, LGD: {formatPercent(selectedQuadrant.lgd)})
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
