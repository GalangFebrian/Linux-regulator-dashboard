"use client";
import React, { useState } from "react";
import CarRatioGauge from "./CarRatioGauge";
import EclChargePie from "./EclChargePie";
import CarTrendChart from "./CarTrendChart";
import AtmrEfficiency from "./AtmrEfficiency";

export default function CapitalAtmrImpact() {
  const [isImpactActive, setIsImpactActive] = useState(true);

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col items-center pb-5 mb-5">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-600">
            ECL Financial Impact
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isImpactActive}
            onClick={() => setIsImpactActive((prev) => !prev)}
            className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1 ${
              isImpactActive ? "bg-slate-800" : "bg-slate-300"
            }`}
          >
            <span className="sr-only">Toggle ECL Financial Impact</span>
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                isImpactActive ? "translate-x-5" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="flex flex-col space-y-6 flex-1">
        <CarRatioGauge />
        
        <hr className="border-t border-slate-200/80 my-2" />

        <div>
          <h4 className="text-center text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">CAR Trend (Last 6 Months)</h4>
          <div className="flex flex-col space-y-4">
            <EclChargePie />
            <div className="mt-6">
              <CarTrendChart />
            </div>
          </div>
        </div>
        
        <hr className="border-t border-slate-200/80 my-2" />

        <div>
          <h4 className="text-center text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3">ATMR Efficiency Breakdown</h4>
          <AtmrEfficiency />
        </div>
      </div>
    </div>
  );
}
