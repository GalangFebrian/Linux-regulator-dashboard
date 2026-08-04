"use client";
import React from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const dummyEclData = [
  { month: "Sep", ecl: 120 },
  { month: "Okt", ecl: 135 },
  { month: "Nov", ecl: 110 },
  { month: "Des", ecl: 145 },
  { month: "Jan", ecl: 155 },
  { month: "Feb", ecl: 148 },
];

export default function PsakEclChart() {
  return (
    <>
      <div className="flex items-baseline gap-3 mb-6">
        <span className="text-4xl font-black text-slate-900">Rp 148.5 M</span>
        <span className="text-sm font-bold text-emerald-600 bg-emerald-100/50 px-2 py-0.5 rounded border border-emerald-200">
          ↓ 4.5% MoM
        </span>
      </div>

      <div className="flex-1 w-full min-h-0 h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={dummyEclData}
            margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#64748b", fontWeight: 600 }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "#94a3b8" }}
            />
            <Tooltip
              cursor={{ fill: "#f1f5f9" }}
              contentStyle={{
                borderRadius: "8px",
                border: "none",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                fontWeight: "bold",
                color: "#1e293b",
              }}
              formatter={(value: any, name: any) => [
                `Rp ${value} M`,
                name === "ecl" ? "ECL Value" : "Trend",
              ]}
            />
            <Bar
              dataKey="ecl"
              name="ecl"
              fill="rgba(59, 130, 246, 0.7)"
              radius={[4, 4, 0, 0]}
              barSize={28}
            />
            <Line
              type="monotone"
              dataKey="ecl"
              name="trend"
              stroke="#f59e0b"
              strokeWidth={3}
              dot={{ r: 4, fill: "#f59e0b", strokeWidth: 2, stroke: "#fff" }}
              activeDot={{ r: 6 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
