"use client";
import React from "react";
import { Info, Loader2 } from "lucide-react";
import LcrGauge from "./LcrGauge";
import PsakEclChart from "./PsakEclChart";
import CapitalAtmrImpact from "./CapitalAtmrImpact";
import NsfrGauge from "./NfsrGauge";

interface FinancialIndicator {
  indicator: string;
  target: string;
  impact: string;
}

const tableData: FinancialIndicator[] = [
  { indicator: "LCR", target: "Current", impact: "Downs 0.2%" },
  { indicator: "LCR", target: "LCR", impact: "Upward Trend" },
  { indicator: "NSFR", target: "Stable", impact: "Monitor 0.2%" },
  { indicator: "NPF", target: "Monitor", impact: "Upward Trend" },
];

const FinancialIndicatorsTable = ({ data }: { data: FinancialIndicator[] }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-sm text-left">
      <thead className="bg-slate-50 text-slate-800 font-bold uppercase text-[9px] tracking-wider border-b border-slate-200">
        <tr>
          <th className="px-4 py-3">Indicator</th>
          <th className="px-4 py-3">Target</th>
          <th className="px-4 py-3">ECL Impact</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {data.map((row, idx) => (
          <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
            <td className="px-4 py-3 font-bold text-slate-900 text-xs">{row.indicator}</td>
            <td className="px-4 py-3 text-slate-800 text-xs">{row.target}</td>
            <td className="px-4 py-3">
              <span className={`px-2 py-1 rounded border text-[10px] font-semibold whitespace-nowrap ${row.impact.includes("Down") ? "bg-red-50 border-red-200 text-red-600" : "bg-emerald-50 border-emerald-200 text-emerald-600"}`}>
                {row.impact}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const HeatmapLoadingState = () => (
  <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400">
    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
    <span className="text-sm font-medium">Loading Heatmap Data...</span>
  </div>
);

const SummaryDashboardClient = () => {
  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-200 text-slate-800 min-h-screen p-6 font-sans">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Kolom Kiri: PSAK 413 */}
        <div className="flex flex-col gap-6">
          <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/40 shadow-lg p-4 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <h2 className="text-lg font-bold text-slate-900">PSAK 413 Risk Engine</h2>
            <p className="text-xs text-slate-600 italic mb-4">Total ECL (CKPN) Movement</p>
            <PsakEclChart />
          </div>
        </div>

        {/* Kolom Tengah: Capital & ATMR */}
        <div className="flex flex-col gap-6">
          <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/40 shadow-lg p-4 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Capital & ATMR Impact</h2>
            <CapitalAtmrImpact />
          </div>
        </div>

        {/* Kolom Kanan: Liquidity & Funding */}
        <div className="flex flex-col gap-6">
          <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/40 shadow-lg p-6 space-y-6 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Liquidity & Funding (PSAK Link)</h2>

            <div>
              <h3 className="text-center text-sm font-semibold text-slate-700 mb-3">LCR Stress Snapshot</h3>
              <div className="grid grid-cols-2 gap-4">
                <LcrGauge value={135} label="Construction" />
                <LcrGauge value={12.0} label="Inflation Rate Pessimistic" />
              </div>
            </div>

            <hr className="border-slate-200/80" />

            <div>
              <h3 className="text-center text-sm font-semibold text-slate-700 mb-3">NSFR Alignment Snapshot</h3>
              <div className="grid grid-cols-2 gap-4">
                <NsfrGauge value={110} label="Inflation Rate Pessimistic" />
                <NsfrGauge value={110} label="Stable Funding Gap" />
              </div>
            </div>
          </div>

          <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/40 shadow-lg p-4 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
            <h2 className="text-base font-bold text-slate-900 mb-4">Integrated Financial Indicators</h2>
            <FinancialIndicatorsTable data={tableData} />
          </div>
        </div>

      </div>
    </div>
  );
};

export default SummaryDashboardClient;
