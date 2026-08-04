"use client";
import React from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

export default function EclChargePie() {
  const pieData = [
    { name: "Commodities", value: 50, color: "#10b981" },
    { name: "Trade", value: 10, color: "#3b82f6" },
    { name: "Manufacturing", value: 5, color: "#f59e0b" },
    { name: "Others", value: 35, color: "#ef4444" },
  ];

  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="bg-slate-800 text-white p-4 rounded-xl flex-1 shadow-sm">
        <p className="text-xs text-slate-300 mb-1">Total CKPN (ECL) Charge</p>
        <p className="text-lg font-bold text-white">-Rp 230 Billion</p>
      </div>

      <div className="w-32 h-32 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              outerRadius={55}
              dataKey="value"
              stroke="#fff"
              strokeWidth={2}
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ borderRadius: "8px", fontSize: "12px" }}
              formatter={(value: any, name: any) => [`${value}%`, name]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
