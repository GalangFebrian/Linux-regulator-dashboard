"use client";
import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface Props {
  value: number;
  label: string;
}

export default function GenericGauge({ value, label }: Props) {
  const clampedValue = Math.min(Math.max(0, value), 100);

  // Logic warna: Hijau jika >= 100, Merah jika < 100 (bisa disesuaikan nanti)
  const fillColor = value >= 100 ? "#22c55e" : "#ef4444";

  const gaugeData = [
    { name: "Filled", value: clampedValue, color: fillColor },
    { name: "Empty", value: 100 - clampedValue, color: "#e2e8f0" },
  ];

  const needleRotation = (clampedValue / 100) * 180 - 90;

  return (
    <div className="flex flex-col items-center w-full">
      {/* Container Gauge yang fleksibel ukurannya */}
      <div className="relative w-full aspect-[2/1] max-w-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={gaugeData}
              cx="50%"
              cy="100%"
              startAngle={180}
              endAngle={0}
              innerRadius="70%"
              outerRadius="100%"
              paddingAngle={0}
              dataKey="value"
              stroke="none"
            >
              {gaugeData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Jarum (Needle) */}
        <div
          className="absolute left-1/2 bottom-0 z-10 transition-transform duration-700 ease-out"
          style={{
            transformOrigin: "bottom center",
            transform: `translateX(-50%) rotate(${needleRotation}deg)`,
          }}
        >
           <svg
            width="8"
            height="35"
            viewBox="0 0 8 35"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ overflow: "visible" }}
          >
            <path d="M 4 0 L 1 35 L 7 35 Z" fill="#1e293b" />
            <circle cx="4" cy="35" r="4" fill="#1e293b" />
            <circle cx="4" cy="35" r="1.5" fill="white" />
          </svg>
        </div>
      </div>

      <div className="flex flex-col items-center mt-2">
        <span className="text-sm font-bold text-slate-800">
          {value.toFixed(1)}%
        </span>
        <span className="text-[10px] text-slate-500 font-medium text-center leading-tight mt-0.5">
          {label}
        </span>
      </div>
    </div>
  );
}
