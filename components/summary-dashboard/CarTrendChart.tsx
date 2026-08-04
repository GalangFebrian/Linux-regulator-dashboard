"use client";
import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function CarTrendChart() {
  const trendData = [
    { month: "Sep", car: 18 },
    { month: "Okt", car: 16.5 },
    { month: "Nov", car: 14 },
    { month: "Des", car: 11 },
    { month: "Jan", car: 9 },
    { month: "Feb", car: 8.5 },
  ];

  return (
    <div className="py-2">
      {/* Judul dipindahkan ke komponen induk CapitalAtmrImpact.tsx */}
      <div className="w-full h-32">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={trendData}
            margin={{ top: 5, right: 10, left: -25, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "8px",
                fontSize: "12px",
                border: "none",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
              }}
              formatter={(value: any) => [`${value}%`, "CAR Ratio"]}
            />
            <Line
              type="monotone"
              dataKey="car"
              stroke="#ef4444"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
