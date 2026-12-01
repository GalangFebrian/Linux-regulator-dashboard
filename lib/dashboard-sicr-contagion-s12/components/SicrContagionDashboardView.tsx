"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SicrContagionData } from "@/lib/dashboard-sicr-contagion-s12/services/sicrContagionDb.service";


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

export default function SicrContagionDashboardView({
  initialData,
  initialTheme
}: {
  initialData: SicrContagionData;
  initialTheme?: DashboardTheme | null;
}) {
  const [theme, setTheme] = React.useState<DashboardTheme | null>(initialTheme || null);

  const router = useRouter();
  const searchParams = useSearchParams();

  const [periode, setPeriode] = useState(searchParams.get("periode") || "2025-12-31");
  const [branch, setBranch] = useState("KONSOLIDASI NASIONAL");
  const [focus, setFocus] = useState("Cross-Default & Migrasi Stage 1 ke Stage 2");

  const handlePeriodeChange = (newPeriode: string) => {
    setPeriode(newPeriode);
    const params = new URLSearchParams(searchParams.toString());
    if (newPeriode) params.set("periode", newPeriode);
    router.push(`?${params.toString()}`);
  };

  const { kpi, tableData } = initialData;

  // Pagination and Search state
  const [currentPage, setCurrentPage] = React.useState(1);
  const [searchQuery, setSearchQuery] = React.useState("");
  const itemsPerPage = 10;

  // Filter data based on search query
  const filteredTableData = React.useMemo(() => {
    if (!searchQuery.trim()) return tableData;
    const query = searchQuery.toLowerCase();
    return tableData.filter(
      (row) =>
        row.cif.toLowerCase().includes(query) ||
        row.namaNasabah.toLowerCase().includes(query)
    );
  }, [tableData, searchQuery]);

  // Reset page when data or search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [filteredTableData]);

  const totalPages = Math.ceil(filteredTableData.length / itemsPerPage) || 1;
  const currentTableData = filteredTableData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const s1Ratio = kpi.totalPortfolio > 0 ? (kpi.eadStage1 / kpi.totalPortfolio) * 100 : 0;
  const s2AsliRatio = kpi.totalPortfolio > 0 ? ((kpi.eadStage2 - kpi.totalContagion) / kpi.totalPortfolio) * 100 : 0;
  const s2ContagionRatio = kpi.totalPortfolio > 0 ? (kpi.totalContagion / kpi.totalPortfolio) * 100 : 0;
  const s2Ratio = s2AsliRatio + s2ContagionRatio;
  const migrationRate = kpi.migrationRate !== undefined ? kpi.migrationRate : 0;

  // Helper to place text in the middle of a donut slice
  const getCoordinatesForPercent = (percent: number, r: number = 38) => {
    // Convert 0-100 to angle in radians. 0% is at the top (-90 degrees)
    const angle = (percent / 100) * 2 * Math.PI - (Math.PI / 2);
    // Radius of the label placement
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    return {
      left: `${50 + x}%`,
      top: `${50 + y}%`,
      transform: 'translate(-50%, -50%)'
    };
  };

  const s1Mid = s1Ratio / 2;
  const s2AsliMid = s1Ratio + (s2AsliRatio / 2);
  const s2ContagionMid = s1Ratio + s2AsliRatio + (s2ContagionRatio / 2);

  // Format currency dynamically based on magnitude
  const formatMiliar = (val: number) => {
    const miliar = val / 1e9;
    if (Math.abs(miliar) >= 1000) {
      return `Rp ${(miliar / 1000).toFixed(2).replace('.', ',')} Triliun`;
    }
    return `Rp ${miliar.toFixed(2).replace('.', ',')} Miliar`;
  };

  const formatDynamicLabel = (miliarVal: number) => {
    if (Math.abs(miliarVal) >= 1000) {
      return `${(miliarVal / 1000).toFixed(2).replace('.', ',')} T`;
    }
    return `${miliarVal.toFixed(2).replace('.', ',')} M`;
  };

  const formatRupiah = (val: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);

  // Waterfall Chart Variables (in Miliar)
  const wfContagion = kpi.totalContagion / 1e9;
  const wfS1Final = kpi.eadStage1 / 1e9;
  const wfS2Original = (kpi.eadStage2 - kpi.totalContagion) / 1e9;
  const wfS2Final = kpi.eadStage2 / 1e9;
  const wfS1Original = wfS1Final + wfContagion;
  const maxY = Math.max(wfS1Original, wfS2Final) * 1.05; // Dynamic Max for Y-axis

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6 font-sans">
      {/* HEADER PANEL */}
      <div className="mb-6 rounded-sm shadow-sm" style={{ backgroundColor: (initialData as any).theme?.color_bg_header || '#144c20' }}>
        <div className="flex flex-col border-b border-white/20" style={{ padding: '12px 16px' }}>
          <h1 className="text-sm md:text-lg font-bold uppercase tracking-wider" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>{initialData.namaBank} | ECL INTEGRATION HUB</h1>
          <h2 className="text-lg md:text-2xl font-bold mt-1.5" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>SICR Contagion & Staging Report</h2>
        </div>

        <div className="flex flex-wrap gap-8 text-sm px-4 py-3">
          <div className="flex items-center gap-4">
            <span className="font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Posisi Data:</span>
            <input
              type="date"
              className="bg-white border border-slate-300 rounded px-3 py-1 text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 cursor-pointer w-40"
              value={periode}
              onChange={(e) => handlePeriodeChange(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>Focus</span>
            <select
              className="bg-white border border-slate-300 rounded px-3 py-1 text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 w-80 cursor-pointer"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            >
              <option>Cross-Default & Migrasi Stage 1 ke Stage 2</option>
            </select>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-medium" style={{ color: (initialData as any).theme?.color_text_primary || '#ffffff' }}>CABANG</span>
            <select
              className="bg-white border border-slate-300 rounded px-3 py-1 text-slate-800 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 w-64"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
            >
              <option>ALL CABANG</option>
            </select>
          </div>
        </div>
      </div>

      {/* ROW 1: EXECUTIVE STAGING & CONTAGION KPI CARDS */}
      <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">ROW 1: EXECUTIVE STAGING & CONTAGION KPI CARDS</h2>
      <div className="mb-6 px-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', width: '100%' }}>
        {/* KPI 1 */}
        <div className="rounded-lg overflow-hidden flex flex-col shadow-sm" style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}>
          <div className="py-2 px-4 text-xs font-semibold text-center uppercase text-white" style={{ backgroundColor: '#1c5a20', borderBottom: '1px solid #144c20' }}>
            EAD STAGE 1 VS STAGE 2 RATIO
          </div>
          <div className="flex-1 flex flex-col justify-center items-center py-6 px-4">
            <div className="text-3xl md:text-4xl font-bold text-slate-800">{s1Ratio.toFixed(2).replace('.', ',')}% : {s2Ratio.toFixed(2).replace('.', ',')}%</div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="rounded-lg overflow-hidden flex flex-col shadow-sm" style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}>
          <div className="py-2 px-4 text-xs font-semibold text-center uppercase text-white" style={{ backgroundColor: '#1c5a20', borderBottom: '1px solid #144c20' }}>
            SICR CONTAGION IMPACT AMOUNT <span className="lowercase font-normal text-slate-200">(Nominal)</span>
          </div>
          <div className="flex-1 flex flex-col justify-center items-center py-6 px-4">
            <div className="text-3xl md:text-4xl font-bold text-slate-800">{formatMiliar(kpi.totalContagion)}</div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="rounded-lg overflow-hidden flex flex-col shadow-sm" style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}>
          <div className="py-2 px-4 text-xs font-semibold text-center uppercase text-white" style={{ backgroundColor: '#1c5a20', borderBottom: '1px solid #144c20' }}>
            STAGE 2 MIGRATION RATE <span className="lowercase font-normal text-slate-200">(MoM Trend)</span>
          </div>
          <div className="flex-1 flex flex-col justify-center items-center py-6 px-4">
            <div className={`text-3xl md:text-4xl font-bold flex items-center gap-2 ${
              migrationRate < 0 ? 'text-[#00A651]' : migrationRate > 0 ? 'text-[#DC2626]' : 'text-slate-800'
            }`}>
              {migrationRate < 0 && <span style={{ fontSize: '0.7em' }}>▼</span>}
              {migrationRate > 0 && <span style={{ fontSize: '0.7em' }}>▲</span>}
              <span>
                {Math.abs(migrationRate).toFixed(2).replace('.', ',')}%
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="rounded-lg overflow-hidden flex flex-col shadow-sm" style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}>
          <div className="py-2 px-4 text-xs font-semibold text-center uppercase text-white" style={{ backgroundColor: '#1c5a20', borderBottom: '1px solid #144c20' }}>
            TOTAL EAD DIKALI PD LIFETIME <span className="lowercase font-normal text-slate-200">(S2 Final)</span>
          </div>
          <div className="flex-1 flex flex-col justify-center items-center py-6 px-4">
            <div className="text-3xl md:text-4xl font-bold text-slate-800">{formatMiliar(kpi.eadStage2)}</div>
          </div>
        </div>
      </div>

      {/* ROW 2: VISUAL ANALYTICS */}
      <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 px-2">ROW 2: VISUAL ANALYTICS - STAGING DISTRIBUTION & CONTAGION EFFECT</h2>
      <div className="mb-6 px-2" style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>

        {/* CHART A: DONUT CHART */}
        <div className="rounded-lg relative p-4 flex flex-col shadow-sm" style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}>
          <div className="absolute top-4 left-4 text-xl font-bold text-slate-400">A</div>
          <h3 className="text-center text-sm font-bold uppercase tracking-wider mb-6 text-slate-800">DISTRIBUSI EAD FINAL (DONUT CHART)</h3>

          <div className="flex-1 flex items-center justify-center">
            {/* Custom CSS Donut Chart */}
            <div className="relative w-48 h-48 rounded-full flex items-center justify-center overflow-hidden"
              style={{
                background: kpi.totalPortfolio === 0 ? '#e2e8f0' : `conic-gradient(#65a30d 0% ${s1Ratio}%, #0284c7 ${s1Ratio}% ${s1Ratio + s2AsliRatio}%, #f59e0b ${s1Ratio + s2AsliRatio}% 100%)`
              }}>
              {/* Hole perfectly centered and matches parent background (white) */}
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '58%', height: '58%', borderRadius: '50%', backgroundColor: '#ffffff', zIndex: 10 }}></div>

              {/* Labels on Donut */}
              {s1Ratio > 0 && <span style={{ position: 'absolute', ...getCoordinatesForPercent(s1Mid, 38), color: 'white', fontWeight: 'bold', fontSize: '14px', zIndex: 20, textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>{s1Ratio.toFixed(0)}%</span>}
              {s2AsliRatio > 0 && <span style={{ position: 'absolute', ...getCoordinatesForPercent(s2AsliMid, 45), color: 'white', fontWeight: 'bold', fontSize: '14px', zIndex: 20, textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>{s2AsliRatio.toFixed(0)}%</span>}
              {s2ContagionRatio > 0 && <span style={{ position: 'absolute', ...getCoordinatesForPercent(s2ContagionMid, 30), color: 'white', fontWeight: 'bold', fontSize: '14px', zIndex: 20, textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>{s2ContagionRatio.toFixed(0)}%</span>}
            </div>

            {/* Legend */}
            <div className="ml-8 flex flex-col space-y-6">
              <div className="flex items-start">
                <div className="w-3 h-3 mt-1 mr-3 rounded-sm" style={{ backgroundColor: '#65a30d' }}></div>
                <div>
                  <div className="text-sm font-semibold text-slate-700">Stage 1 Final</div>
                  <div className="text-xs text-slate-500">(Lancar Murni - PD 12 Bulan)</div>
                </div>
              </div>
              <div className="flex items-start">
                <div className="w-3 h-3 mt-1 mr-3 rounded-sm" style={{ backgroundColor: '#0284c7' }}></div>
                <div>
                  <div className="text-sm font-semibold text-slate-700">Stage 2 Asli</div>
                  <div className="text-xs text-slate-500">(Trigger Finansial/Tunggakan)</div>
                </div>
              </div>
              <div className="flex items-start">
                <div className="w-3 h-3 mt-1 mr-3 rounded-sm" style={{ backgroundColor: '#f59e0b' }}></div>
                <div>
                  <div className="text-sm font-semibold text-slate-700">Stage 2 Hasil Contagion</div>
                  <div className="text-xs text-slate-500">(Tertular dari grup)</div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-500 italic">
            Note: {s2ContagionRatio.toFixed(2).replace('.', ',')}% EAD yang sebelumnya tampak sehat di CBS harus dihitung menggunakan PD Lifetime.
          </div>
        </div>

        {/* CHART B: WATERFALL CHART */}
        <div className="rounded-lg relative p-4 flex flex-col shadow-sm" style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1' }}>
          <div className="absolute top-4 left-4 text-xl font-bold text-slate-400">B</div>
          <h3 className="text-center text-sm font-bold uppercase tracking-wider mb-6 text-slate-800">S1 KE S2 MIGRATION WATERFALL (BAR)</h3>

          <div className="flex-1 flex flex-row pt-8" style={{ minHeight: '300px' }}>
            {maxY > 0 ? (
              <>
                {/* Y-Axis */}
                <div className="flex flex-col justify-between items-end pr-2 pl-6 text-xs text-slate-500 relative whitespace-nowrap" style={{ borderRight: '1px solid #94a3b8', width: '88px', paddingBottom: '60px' }}>
                  <span>{formatDynamicLabel(maxY)}</span>
                  <span>{formatDynamicLabel(maxY * 0.75)}</span>
                  <span>{formatDynamicLabel(maxY * 0.5)}</span>
                  <span>{formatDynamicLabel(maxY * 0.25)}</span>
                  <span className="mb-2 font-semibold">Rp</span>
                  <div className="absolute top-1/2 -left-4 -translate-y-1/2 -rotate-90 whitespace-nowrap text-xs text-slate-500 font-bold tracking-widest">{maxY >= 1000 ? "Rp Triliun" : "Rp Miliar"}</div>
                </div>

                {/* Bars Area */}
                <div className="flex-1 flex flex-col pl-2 relative">
                  <div style={{ flex: 1, position: 'relative', borderBottom: '1px solid #94a3b8', display: 'flex' }}>

                    {/* Dashed lines connecting the steps */}
                    <div style={{ position: 'absolute', borderTop: '1px dashed #64748b', zIndex: 0, top: `${100 - (wfS1Original / maxY * 100)}%`, left: '8.33%', width: '16.66%' }}></div>
                    <div style={{ position: 'absolute', borderTop: '1px dashed #64748b', zIndex: 0, top: `${100 - (wfS1Final / maxY * 100)}%`, left: '25%', width: '16.66%' }}></div>
                    <div style={{ position: 'absolute', borderTop: '1px dashed #64748b', zIndex: 0, top: `${100 - (wfS2Original / maxY * 100)}%`, left: '58.33%', width: '16.66%' }}></div>
                    <div style={{ position: 'absolute', borderTop: '1px dashed #64748b', zIndex: 0, top: `${100 - (wfS2Final / maxY * 100)}%`, left: '75%', width: '16.66%' }}></div>

                    {/* S1 Original */}
                    <div style={{ width: '16.66%', position: 'relative', height: '100%', display: 'flex', justifyContent: 'center' }}>
                      <div style={{ position: 'absolute', bottom: 0, width: '80%', backgroundColor: '#65a30d', height: `${(wfS1Original / maxY) * 100}%`, zIndex: 10 }}></div>
                      <span style={{ position: 'absolute', bottom: `${(wfS1Original / maxY) * 100}%`, marginBottom: '8px', color: '#1e293b', fontSize: '12px', fontWeight: 'bold' }}>{formatDynamicLabel(wfS1Original)}</span>
                    </div>

                    {/* (-) Contagion */}
                    <div style={{ width: '16.66%', position: 'relative', height: '100%', display: 'flex', justifyContent: 'center' }}>
                      <div style={{ position: 'absolute', bottom: `${(wfS1Final / maxY) * 100}%`, width: '80%', backgroundColor: '#f59e0b', height: `${Math.max((wfContagion / maxY) * 100, 0.5)}%`, zIndex: 10 }}></div>
                      <span style={{ position: 'absolute', top: `${100 - (wfS1Final / maxY * 100)}%`, marginTop: '8px', color: '#334155', fontSize: '11px', fontWeight: 'bold', textAlign: 'center', lineHeight: '1.3' }}>(-) Terseret<br />Contagion<br />({formatDynamicLabel(wfContagion)})</span>
                    </div>

                    {/* S1 Final */}
                    <div style={{ width: '16.66%', position: 'relative', height: '100%', display: 'flex', justifyContent: 'center' }}>
                      <div style={{ position: 'absolute', bottom: 0, width: '80%', backgroundColor: '#65a30d', height: `${(wfS1Final / maxY) * 100}%`, zIndex: 10 }}></div>
                      <span style={{ position: 'absolute', bottom: `${(wfS1Final / maxY) * 100}%`, marginBottom: '8px', color: '#1e293b', fontSize: '12px', fontWeight: 'bold' }}>{formatDynamicLabel(wfS1Final)}</span>
                    </div>

                    {/* S2 Original */}
                    <div style={{ width: '16.66%', position: 'relative', height: '100%', display: 'flex', justifyContent: 'center' }}>
                      <div style={{ position: 'absolute', bottom: 0, width: '80%', backgroundColor: '#0284c7', height: `${(wfS2Original / maxY) * 100}%`, zIndex: 10 }}></div>
                      <span style={{ position: 'absolute', bottom: `${(wfS2Original / maxY) * 100}%`, marginBottom: '8px', color: '#1e293b', fontSize: '12px', fontWeight: 'bold' }}>{formatDynamicLabel(wfS2Original)}</span>
                    </div>

                    {/* (+) Contagion */}
                    <div style={{ width: '16.66%', position: 'relative', height: '100%', display: 'flex', justifyContent: 'center' }}>
                      <div style={{ position: 'absolute', bottom: `${(wfS2Original / maxY) * 100}%`, width: '80%', backgroundColor: '#f59e0b', height: `${Math.max((wfContagion / maxY) * 100, 0.5)}%`, zIndex: 10 }}></div>
                      <span style={{ position: 'absolute', bottom: `calc(${((wfS2Original / maxY) * 100) + Math.max((wfContagion / maxY) * 100, 0.5)}% + 8px)`, marginBottom: '8px', color: '#334155', fontSize: '11px', fontWeight: 'bold', textAlign: 'center', lineHeight: '1.3' }}>(+) Tambahan<br />Contagion<br />({formatDynamicLabel(wfContagion)})</span>
                    </div>

                    {/* S2 Final */}
                    <div style={{ width: '16.66%', position: 'relative', height: '100%', display: 'flex', justifyContent: 'center' }}>
                      <div style={{ position: 'absolute', bottom: 0, width: '80%', backgroundColor: '#0284c7', height: `${(wfS2Final / maxY) * 100}%`, zIndex: 10 }}></div>
                      <span style={{ position: 'absolute', bottom: `${(wfS2Final / maxY) * 100}%`, marginBottom: '8px', color: '#1e293b', fontSize: '12px', fontWeight: 'bold' }}>{formatDynamicLabel(wfS2Final)}</span>
                    </div>

                  </div>

                  {/* X-Axis Labels directly under bars */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', marginTop: '8px' }}>
                    <div className="text-center text-xs font-medium text-slate-600 leading-tight">S1 Asli<br />({formatDynamicLabel(wfS1Original)})</div>
                    <div className="text-center text-xs font-medium text-slate-600 leading-tight">(-) Terseret<br />Contagion</div>
                    <div className="text-center text-xs font-medium text-slate-600 leading-tight">S1 Final<br />({formatDynamicLabel(wfS1Final)})</div>
                    <div className="text-center text-xs font-medium text-slate-600 leading-tight">S2 Asli<br />({formatDynamicLabel(wfS2Original)})</div>
                    <div className="text-center text-xs font-medium text-slate-600 leading-tight">(+) Tambahan<br />Contagion</div>
                    <div className="text-center text-xs font-medium text-slate-600 leading-tight">S2 Final<br />({formatDynamicLabel(wfS2Final)})</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400 italic">Data Tidak Tersedia</div>
            )}
          </div>
        </div>

      </div>

      {/* ROW 3: COMPLIANCE WATCHLIST */}
      <div className="flex justify-between items-center mb-2 px-2">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">ROW 3: COMPLIANCE WATCHLIST - TOP CIF DENGAN DAMPAK PENULARAN (CONTAGION) TERTINGGI</h2>
        <div className="relative">
          <input
            type="text"
            placeholder="Cari CIF atau Nama Nasabah..."
            className="text-sm px-3 py-1.5 pr-8 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 min-w-[280px] bg-white shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
          </svg>
        </div>
      </div>
      <div className="bg-white rounded-lg border border-slate-300 overflow-hidden shadow-sm mb-6 mx-2">
        <div className="bg-emerald-100 py-3 border-b border-emerald-200 text-center text-sm font-bold text-emerald-900">
          TABLE C: DAFTAR NASABAH (CIF) YANG MENULARKAN STATUS STAGE 2 KE FASILITAS LANCAR (S1 → S2)
        </div>
        <table className="w-full text-sm text-left text-slate-700">
          <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-200">
            <tr>
              <th scope="col" className="px-6 py-3 font-bold">CIF</th>
              <th scope="col" className="px-6 py-3 font-bold">Nama Nasabah (Grup)</th>
              <th scope="col" className="px-6 py-3 font-bold text-right">EAD S2 Asli (Pemicu)</th>
              <th scope="col" className="px-6 py-3 font-bold text-right">EAD S1 Tertular</th>
              <th scope="col" className="px-6 py-3 font-bold text-right">EAD S2 Final</th>
              <th scope="col" className="px-6 py-3 font-bold">Alasan Trigger SICR</th>
            </tr>
          </thead>
          <tbody>
            {currentTableData.map((row, i) => (
              <tr key={i} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-mono">{row.cif}</td>
                <td className="px-6 py-4 font-semibold text-slate-900">{row.namaNasabah}</td>
                <td className="px-6 py-4 text-right font-mono">{formatRupiah(row.eadS2Asli)}</td>
                <td className="px-6 py-4 text-right font-mono font-medium text-amber-600">{formatRupiah(row.eadS1Tertular)}</td>
                <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600">{formatRupiah(row.eadS2Final)}</td>
                <td className="px-6 py-4 text-slate-600">{row.alasanTrigger}</td>
              </tr>
            ))}
            {currentTableData.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-500 italic">
                  Tidak ada nasabah yang sesuai dengan pencarian Anda
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex justify-between items-center bg-slate-50">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors text-sm"
            >
              Sebelumnya
            </button>
            <span className="text-sm font-medium text-slate-500">
              Halaman {currentPage} dari {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors text-sm"
            >
              Selanjutnya
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
