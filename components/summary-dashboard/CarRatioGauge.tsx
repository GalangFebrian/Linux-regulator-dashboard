"use client";
import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { AlertTriangle } from "lucide-react";

export default function CarRatioGauge() {
  const data = [
    { name: "Filled", value: 14.8, color: "#ef4444" },
    { name: "Empty", value: 85.2, color: "#e2e8f0" },
  ];

  return (
    <div className="flex flex-col items-center relative">
      <div className="flex items-center justify-between w-full px-4 absolute top-10">
        <div className="text-[10px] text-slate-400 font-medium leading-tight">
          <p>2%</p>
          <p>9%</p>
        </div>
        <div className="bg-slate-100 border border-slate-200 rounded px-2 py-1 text-[9px] text-slate-600 font-mono text-right">
          <p>6 513 894</p>
          <p className="text-slate-400">1 175 561 M</p>
        </div>
      </div>

      <div className="w-full h-32 relative mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius={80}
              outerRadius={100}
              paddingAngle={0}
              dataKey="value"
              stroke="none"
              cornerRadius={4}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center pointer-events-none">
          <p className="text-xs font-bold text-slate-500 mb-1">
            Post-ECL CAR Ratio
          </p>
          <p className="text-3xl font-black text-slate-800 leading-none">
            14.8%
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-red-500 bg-red-50 border border-red-100 px-3 py-1 rounded-full">
        <AlertTriangle size={14} strokeWidth={2.5} />
        <span className="text-xs font-bold">*Below Regulatory Threshold!</span>
      </div>
    </div>
  );
}
