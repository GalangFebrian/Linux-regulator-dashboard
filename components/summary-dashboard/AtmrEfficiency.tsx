"use client";
import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const MiniGauge = ({
  value,
  color,
  label,
  isWarning = false,
}: {
  value: number;
  color: string;
  label: string;
  isWarning?: boolean;
}) => {
  const data = [
    { value: value, color: color },
    { value: 100 - value, color: "#e2e8f0" },
  ];

  return (
    <div className="flex-1 bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col items-center justify-between">
      <div className="w-full aspect-[2/1] relative mb-2 max-w-[200px] mx-auto">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={data}
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius="75%"
              outerRadius="100%"
              paddingAngle={0}
              dataKey="value"
              stroke="none"
              cornerRadius={5}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* FONT DIKECILIN DI SINI: Pakai text-xl untuk mobile, text-2xl untuk layar agak gede */}
        <div className="absolute bottom-0 left-0 right-0 flex justify-center items-end pointer-events-none pb-0.5">
          <span className="text-xl sm:text-2xl font-black text-slate-800 leading-none">
            {value}%
          </span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 w-full pt-3 sm:pt-4 border-t border-slate-100 mt-3 sm:mt-4">
        {isWarning ? (
          <AlertCircle
            size={16}
            className="text-red-500 shrink-0"
            fill="#fee2e2"
          />
        ) : (
          <CheckCircle2
            size={16}
            className="text-emerald-500 shrink-0"
            fill="#d1fae5"
          />
        )}
        <span className="text-[10px] sm:text-xs font-bold text-slate-600 text-center uppercase tracking-wide">
          {label}
        </span>
      </div>
    </div>
  );
};

export default function AtmrEfficiency() {
  return (
    <div className="flex justify-between items-stretch gap-3 sm:gap-5">
      <MiniGauge value={16.8} color="#10b981" label="Stage 2 & CAR Ratio" />
      <MiniGauge
        value={75}
        color="#ef4444"
        label="Stable & ATMR"
        isWarning={true}
      />
    </div>
  );
}
