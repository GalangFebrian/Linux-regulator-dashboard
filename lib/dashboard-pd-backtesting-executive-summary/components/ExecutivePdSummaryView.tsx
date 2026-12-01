"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  BannerSeverity,
  ExecutivePdSummaryData,
  FairnessStatus,
} from "@/lib/dashboard-pd-backtesting-executive-summary/types/executivePdSummary";

const formatInteger = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value);

const formatDecimal = (value: number, digits = 2) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);

const formatSignedDecimal = (value: number, digits = 2) => {
  const formatted = formatDecimal(Math.abs(value), digits);
  if (value > 0) return `+${formatted}`;
  if (value < 0) return `-${formatted}`;
  return formatted;
};

const formatIndonesianDate = (dateStr: string) => {
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [year, month, day] = parts;
  return `${String(day).padStart(2, "0")} ${months[month - 1] || ""} ${year}`;
};

function getBannerStyle(severity: BannerSeverity) {
  switch (severity) {
    case "CRITICAL":
      return {
        container: "bg-rose-50/85 border-rose-200 border-l-rose-600",
        badge: "bg-rose-600 text-white",
        iconBg: "bg-rose-100 text-rose-700",
        title: "REKOMENDASI AKSI KRITIS",
      };
    case "WARNING":
      return {
        container: "bg-amber-50/85 border-amber-200 border-l-amber-500",
        badge: "bg-amber-500 text-slate-950",
        iconBg: "bg-amber-100 text-amber-700",
        title: "REKOMENDASI AKSI OTOMATIS",
      };
    case "MONITOR":
      return {
        container: "bg-sky-50/85 border-sky-200 border-l-sky-600",
        badge: "bg-sky-600 text-white",
        iconBg: "bg-sky-100 text-sky-700",
        title: "PEMANTAUAN SIKLUS BERIKUTNYA",
      };
    case "HEALTHY":
    default:
      return {
        container: "bg-emerald-50/85 border-emerald-200 border-l-emerald-600",
        badge: "bg-emerald-600 text-white",
        iconBg: "bg-emerald-100 text-emerald-700",
        title: "KALIBRASI OPTIMAL",
      };
  }
}

function getFairnessStyle(status: FairnessStatus): {
  badge: string;
  rowBg: string;
} {
  if (status === "OVER-CONSERVATIVE") {
    return {
      badge: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/25",
      rowBg: "bg-indigo-50/40 border-indigo-200",
    };
  }
  if (status === "UNDERSTATED (RISIKO MODAL)") {
    return {
      badge: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25",
      rowBg: "bg-rose-50/40 border-rose-200",
    };
  }
  return {
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/25",
    rowBg: "bg-emerald-50/40 border-emerald-200",
  };
}

interface DonutSlice {
  name: string;
  value: number;
  pct: number;
  color: string;
}

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: DonutSlice;
  }>;
}

function BinomialDonutTooltip({ active, payload }: DonutTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload;
  if (!slice) return null;

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs text-slate-800">
      <div className="flex items-center gap-2 font-bold text-slate-900">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: slice.color }}
        />
        <span>{slice.name}</span>
      </div>
      <p className="mt-1 tabular-nums text-slate-600">
        Jumlah:{" "}
        <strong className="text-slate-900">{slice.value} Bucket</strong> (
        {formatDecimal(slice.pct, 1)}%)
      </p>
    </div>
  );
}

export default function ExecutivePdSummaryView({
  data,
}: {
  data: ExecutivePdSummaryData;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    meta,
    kpiGlobalCalibration,
    cohort12mSummary,
    shariaGovernance,
    actionRecommendationBanner,
    theme,
  } = data;

  const primaryColor = theme?.color_bg_header || "#287397";
  const headerTextColor = theme?.color_text_primary || "#ffffff";
  const primaryButtonColor = theme?.color_btn_dwnld || primaryColor;
  const secondaryButtonColor = theme?.color_btn_fltr_reprt || "#0f766e";

  const [isExporting, setIsExporting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPendingRefresh, startRefreshTransition] = useTransition();
  const isBusyRefreshing = isRefreshing || isPendingRefresh;
  const [refreshFeedback, setRefreshFeedback] = useState<{
    type: "success" | "error";
    title: string;
    text: string;
  } | null>(null);

  const updateFilters = (nextDate: string, nextDfMode: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextDate) params.set("tanggalFilter", nextDate);
    if (nextDfMode) params.set("dfMode", nextDfMode);
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    if (newDate) {
      updateFilters(newDate, meta.dfMode);
    }
  };

  const handleDfModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMode = e.target.value;
    if (newMode) {
      updateFilters(meta.tanggalPosisiData, newMode);
    }
  };

  const handleRefreshSnapshot = async () => {
    setIsRefreshing(true);
    setRefreshFeedback(null);
    try {
      const res = await fetch(
        "/api/dashboard/dashboard-pd-backtesting-executive-summary/refresh",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tanggalFilter: meta.tanggalPosisiData,
            dfMode: meta.dfMode,
          }),
        }
      );

      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(
          errBody?.message || "Gagal memperbarui snapshot dari database."
        );
      }

      startRefreshTransition(() => {
        router.refresh();
      });
      setRefreshFeedback({
        type: "success",
        title: "Refresh Snapshot Selesai",
        text: `Data snapshot periode ${meta.tanggalPosisiData} (${meta.dfMode}) berhasil diperbarui.`,
      });
    } catch (err) {
      console.error("Failed to refresh snapshot:", err);
      setRefreshFeedback({
        type: "error",
        title: "Refresh Snapshot Gagal",
        text:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memperbarui snapshot.",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBack = () => {
    if (typeof window !== "undefined") {
      // 1. Jika ada referrer dari origin yang sama (bukan halaman ini sendiri)
      if (
        document.referrer &&
        document.referrer.startsWith(window.location.origin) &&
        !document.referrer.includes(window.location.pathname)
      ) {
        window.location.href = document.referrer;
        return;
      }
      // 2. Jika ada riwayat browser di tab ini
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      // 3. Fallback dinamis mengikuti protocol, hostname, dan port aktif
      window.location.href = `${window.location.origin}/pd-backtesting/cohort`;
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      params.set("tanggalFilter", meta.tanggalPosisiData);
      params.set("dfMode", meta.dfMode);

      const res = await fetch(
        `/api/dashboard/dashboard-pd-backtesting-executive-summary?${params.toString()}`
      );
      if (!res.ok) throw new Error("Gagal mengunduh file Excel");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateCompact = meta.tanggalPosisiData.replace(/-/g, "");
      a.download = `Audit_Executive_PD_Summary_${meta.dfMode}_${dateCompact}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error("Failed to export Executive PD Summary:", err);
      alert("Terjadi kesalahan saat mengunduh Kertas Kerja Audit PD Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const { green, amber, red, totalBuckets } =
    kpiGlobalCalibration.binomialTrafficLight;

  const donutData: DonutSlice[] = useMemo(() => {
    const denom = totalBuckets > 0 ? totalBuckets : 1;
    return [
      {
        name: "GREEN (Akurat/Konservatif)",
        value: green,
        pct: (green / denom) * 100,
        color: "#10b981",
      },
      {
        name: "AMBER (Pantau Siklus Depan)",
        value: amber,
        pct: (amber / denom) * 100,
        color: "#f59e0b",
      },
      {
        name: "RED (Wajib Rekalibrasi)",
        value: red,
        pct: (red / denom) * 100,
        color: "#e11d48",
      },
    ];
  }, [green, amber, red, totalBuckets]);

  const bannerStyle = !meta.hasData
    ? {
      container: "bg-slate-100/90 border-slate-300 border-l-slate-500",
      badge: "bg-slate-600 text-white",
      iconBg: "bg-slate-200 text-slate-700",
      title: "DATA TIDAK TERSEDIA",
    }
    : getBannerStyle(actionRecommendationBanner.severity);
  const fairnessStyle = getFairnessStyle(
    shariaGovernance.profitSharingFairnessStatus
  );

  const hlStatus = kpiGlobalCalibration.hosmerLemeshowStatus;
  const hlPassed = hlStatus === "PASSED";
  const hlInsufficient = hlStatus === "INSUFFICIENT_DATA";
  const pValNum = kpiGlobalCalibration.hosmerLemeshowPValue;
  // Scale bar 0.00 to 0.30 so alpha = 0.05 sits cleanly around 16.7%
  const pValBarWidth =
    pValNum === null ? 0 : Math.min(100, Math.max(4, (pValNum / 0.3) * 100));

  // Ratio bar 0.60 to 1.40 so [0.85..1.20] proportional zone is centered visually
  const ratioValue = cohort12mSummary.predToActualRatio;
  const ratioPositionPct = Math.min(
    98,
    Math.max(2, ((ratioValue - 0.6) / 0.8) * 100)
  );

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-[#f2f6fa] to-slate-100/90 p-4 md:p-5 font-sans text-slate-800">
      <div className="w-full space-y-5">
        {/* Header Section — konsisten dengan Dashboard 1 */}
        <div
          className="rounded-xl px-5 py-4 shadow-md border border-black/5 flex flex-col justify-center"
          style={{
            backgroundColor: primaryColor,
            color: headerTextColor,
          }}
        >
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center w-full gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-90 mb-1">
                {meta.bankName}
              </p>
              <h1 className="text-lg xl:text-xl font-extrabold uppercase tracking-wide mb-0.5">
                CORE RISK ENGINE | PD STATISTICAL BACKTESTING
              </h1>
              <h2 className="text-xs md:text-sm font-semibold opacity-95 tracking-wide">
                EXECUTIVE PD CALIBRATION &amp; SHARIA GOVERNANCE SUMMARY
              </h2>
            </div>

            {/* Filter Header: Periode Uji (T0) & Mode df */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-shrink-0">
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 rounded-lg px-2.5 py-1.5">
                <span className="text-xs font-semibold opacity-95 whitespace-nowrap">
                  Periode Uji (T0):
                </span>
                <div className="flex items-center bg-white text-slate-800 px-2 py-1 rounded-md text-xs font-bold shadow-sm">
                  <input
                    type="date"
                    value={meta.tanggalPosisiData}
                    onChange={handleDateChange}
                    aria-label="Periode Uji T0"
                    className="bg-transparent outline-none cursor-pointer text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 rounded-lg px-2.5 py-1.5">
                <span className="text-xs font-semibold opacity-95 whitespace-nowrap">
                  Mode df:
                </span>
                <div className="flex items-center bg-white text-slate-800 px-2 py-1 rounded-md text-xs font-bold shadow-sm">
                  <select
                    value={meta.dfMode}
                    onChange={handleDfModeChange}
                    aria-label="Mode Degrees of Freedom"
                    className="bg-transparent outline-none cursor-pointer text-slate-800 font-bold pr-1 max-w-[180px] xl:max-w-[220px]"
                  >
                    <option value="OUT_OF_SAMPLE" className="text-slate-800">
                      Out-of-Sample
                    </option>
                    <option value="IN_SAMPLE" className="text-slate-800">
                      In-Sample
                    </option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Metadata Cohort Origin & Snapshot Strip */}
        <div className="bg-white rounded-xl px-5 py-3 shadow-sm border border-slate-200/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-slate-700">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shadow-xs"
                style={{ backgroundColor: primaryColor }}
              >
                <Calendar className="w-4 h-4" />
              </span>
              <span>
                Cohort Awal:{" "}
                <span className="font-bold text-slate-900">
                  {formatIndonesianDate(meta.tanggalCohortAwal)}
                </span>{" "}
                <span className="text-slate-500">
                  (T-12, 100% Stage 1 Performing)
                </span>
              </span>
            </span>
            {meta.isDefaultData && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300">
                <Info className="w-3 h-3" />
                Data Default (Preview)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-600/20 font-bold">
              Mode:{" "}
              {meta.dfMode === "OUT_OF_SAMPLE" ? "Out-of-Sample" : "In-Sample"}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-semibold">
              Snapshot: {meta.generatedAt}
            </span>
          </div>
        </div>

        {/* Banner Rekomendasi Aksi Otomatis (BR-EXEC-PD-05) */}
        <div
          className={`rounded-xl border border-l-4 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${bannerStyle.container}`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`p-2.5 rounded-xl flex-shrink-0 ${bannerStyle.iconBg}`}
            >
              {!meta.hasData ? (
                <Info className="w-5 h-5" />
              ) : actionRecommendationBanner.severity === "HEALTHY" ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-extrabold uppercase tracking-wider ${bannerStyle.badge}`}
                >
                  {bannerStyle.title}
                </span>
                {actionRecommendationBanner.redBuckets && (
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    Fokus RED: {actionRecommendationBanner.redBuckets}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-900 leading-snug">
                {actionRecommendationBanner.message}
              </p>
              {actionRecommendationBanner.actionHint && (
                <p className="text-xs font-bold text-slate-700">
                  &raquo; Aksi: {actionRecommendationBanner.actionHint}
                </p>
              )}
            </div>
          </div>

          <Link
            href={`/modul-dashboard/dashboard-pd-backtesting-binomial-traffic-light?tanggalFilter=${encodeURIComponent(
              meta.tanggalPosisiData
            )}`}
            style={{ backgroundColor: secondaryButtonColor }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all flex-shrink-0"
          >
            <span>Buka Matriks Bucket</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Section 1: KPI Status Kalibrasi Global (Portfolio-Wide) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 1A: Uji Hosmer-Lemeshow */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col">
            <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-1.5 h-5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: primaryColor }}
                />
                <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                  1A. Uji Hosmer-Lemeshow (Holistik Lintas Bucket)
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                ALL_PORTFOLIO
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status Kalibrasi Global
                </span>
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold ${hlInsufficient
                    ? "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300"
                    : hlPassed
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/25"
                      : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25"
                    }`}
                >
                  {hlInsufficient ? (
                    <Info className="w-4 h-4" />
                  ) : hlPassed ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <ShieldAlert className="w-4 h-4" />
                  )}
                  {!meta.hasData || hlInsufficient
                    ? "DATA TIDAK TERSEDIA"
                    : hlPassed
                      ? "PASSED — WELL-CALIBRATED"
                      : "FAILED — PERLU REKALIBRASI"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 tabular-nums">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    P-Value (HL)
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {meta.hasData &&
                      kpiGlobalCalibration.hosmerLemeshowPValue !== null
                      ? formatDecimal(
                        kpiGlobalCalibration.hosmerLemeshowPValue,
                        4
                      )
                      : "-"}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 mt-1">
                    Syarat Kelulusan: &ge;{" "}
                    {formatDecimal(kpiGlobalCalibration.alphaThreshold, 2)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Chi-Square (&chi;&sup2;)
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {meta.hasData &&
                      kpiGlobalCalibration.hosmerLemeshowChi2 !== null
                      ? formatDecimal(
                        kpiGlobalCalibration.hosmerLemeshowChi2,
                        4
                      )
                      : "-"}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 mt-1">
                    {meta.hasData
                      ? `df = ${kpiGlobalCalibration.degreesOfFreedom} Desil`
                      : "df = -"}
                  </p>
                </div>
              </div>

              {/* P-Value Visual Threshold Indicator */}
              <div className="pt-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1.5">
                  <span>0,00</span>
                  <span className="text-amber-700 font-bold">
                    Batas &alpha; = 0,05
                  </span>
                  <span>0,30+</span>
                </div>
                <div className="relative h-3 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${hlInsufficient
                      ? "bg-slate-300"
                      : hlPassed
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                      }`}
                    style={{ width: `${pValBarWidth}%` }}
                  />
                  {/* Threshold marker at 0.05 / 0.30 = 16.67% */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-800"
                    style={{ left: "16.67%" }}
                    title="Threshold Alpha = 0.05"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 1B: Ringkasan Uji Binomial */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col">
            <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-1.5 h-5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: primaryColor }}
                />
                <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                  {meta.hasData
                    ? `1B. Ringkasan Uji Binomial (${totalBuckets} Bucket Risiko Diuji)`
                    : "1B. Ringkasan Uji Binomial"}
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase">
                LINTAS SEGMEN
              </span>
            </div>

            {!meta.hasData || totalBuckets === 0 ? (
              <div className="p-5 flex-1 flex items-center justify-center">
                <div className="w-full h-full min-h-[190px] flex items-center justify-center text-sm font-medium text-slate-500 border border-dashed border-slate-200 rounded-xl bg-slate-50/70">
                  Data Tidak Tersedia
                </div>
              </div>
            ) : (
              <div className="p-5 flex-1 grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
                <div className="sm:col-span-2 relative h-[190px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                        stroke="none"
                      >
                        {donutData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<BinomialDonutTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                      {totalBuckets}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Bucket Diuji
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-3 space-y-3 tabular-nums">
                  {donutData.map((item) => {
                    const barTrackColor =
                      item.color === "#10b981"
                        ? "bg-emerald-500"
                        : item.color === "#f59e0b"
                          ? "bg-amber-500"
                          : "bg-rose-600";
                    const badgePillColor =
                      item.color === "#10b981"
                        ? "bg-emerald-50 text-emerald-700"
                        : item.color === "#f59e0b"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700";

                    return (
                      <div
                        key={item.name}
                        className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                            <span
                              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${badgePillColor}`}
                          >
                            {item.value} Bucket ({formatDecimal(item.pct, 1)}%)
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barTrackColor}`}
                            style={{ width: `${Math.max(0, item.pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Ringkasan Cohort 12 Bulan (T-12 -> T-0) */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden">
          <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="w-1.5 h-5 rounded-full flex-shrink-0"
                style={{ backgroundColor: primaryColor }}
              />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                2. Ringkasan Cohort 12 Bulan (T-12 &rarr; T-0)
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Tie-out rekonsiliatif terhadap Matriks Uji Binomial (BR-EXEC-PD-02)
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
              {/* Angka Pokok 1 */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 overflow-hidden flex flex-col">
                <div
                  className="h-1 w-full"
                  style={{ backgroundColor: primaryColor }}
                />
                <div className="p-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      1. Total Performing (Stage 1)
                    </p>
                    {meta.hasData ? (
                      <>
                        <p className="text-2xl font-extrabold text-slate-900 mt-1.5">
                          {formatInteger(
                            cohort12mSummary.totalPerformingStage1T12
                          )}{" "}
                          <span className="text-sm font-semibold text-slate-500">
                            Fasilitas
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Posisi {formatIndonesianDate(meta.tanggalCohortAwal)}{" "}
                          (100% Non-Default di T-12)
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl font-extrabold text-slate-400 mt-1.5">
                          -
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Data tidak tersedia
                        </p>
                      </>
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700 flex-shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Angka Pokok 2 */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 overflow-hidden flex flex-col">
                <div className="h-1 w-full bg-sky-600" />
                <div className="p-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      2. Ekspektasi Default Prediksi (E)
                    </p>
                    {meta.hasData ? (
                      <>
                        <p className="text-2xl font-extrabold text-slate-900 mt-1.5">
                          {formatDecimal(
                            cohort12mSummary.totalExpectedDefaultE
                          )}{" "}
                          <span className="text-sm font-semibold text-slate-500">
                            Fasilitas
                          </span>
                        </p>
                        <p className="text-xs font-semibold text-sky-700 mt-1">
                          Rata-rata PD Model:{" "}
                          {formatDecimal(cohort12mSummary.avgPredictedPdPct)}%
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl font-extrabold text-slate-400 mt-1.5">
                          -
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Data tidak tersedia
                        </p>
                      </>
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl bg-cyan-50 text-cyan-700 flex-shrink-0">
                    <Activity className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Angka Pokok 3 */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/40 overflow-hidden flex flex-col">
                <div className="h-1 w-full bg-indigo-600" />
                <div className="p-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      3. Realisasi Default Aktual (D)
                    </p>
                    {meta.hasData ? (
                      <>
                        <p className="text-2xl font-extrabold text-slate-900 mt-1.5">
                          {formatInteger(cohort12mSummary.totalActualDefaultD)}{" "}
                          <span className="text-sm font-semibold text-slate-500">
                            Fasilitas
                          </span>
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-indigo-700">
                            ODR:{" "}
                            {formatDecimal(
                              cohort12mSummary.observedDefaultRatePct
                            )}
                            %
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${cohort12mSummary.varianceDMinusE > 0
                              ? "bg-rose-50 text-rose-700"
                              : "bg-emerald-50 text-emerald-700"
                              }`}
                          >
                            Selisih (D - E):{" "}
                            {formatSignedDecimal(
                              cohort12mSummary.varianceDMinusE
                            )}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl font-extrabold text-slate-400 mt-1.5">
                          -
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Data tidak tersedia
                        </p>
                      </>
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 flex-shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>

            {/* Koridor Rasio Prediksi vs Realisasi (BR-EXEC-PD-03) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-800">
                  Koridor Keadilan Rasio Prediksi / Realisasi (E / D):{" "}
                  <span className="text-slate-950 tabular-nums">
                    {cohort12mSummary.totalActualDefaultD > 0
                      ? formatDecimal(ratioValue, 2)
                      : "-"}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Zona Seimbang Syariah: 0,85 – 1,20 (melindungi kecukupan modal
                  sekaligus keadilan porsi bagi hasil deposan)
                </p>
              </div>
              <div className="w-full md:w-72 flex-shrink-0">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1 tabular-nums">
                  <span>0,60 (Under)</span>
                  <span className="text-emerald-700">0,85 – 1,20 (Adil)</span>
                  <span>1,40 (Over)</span>
                </div>
                <div className="relative h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  {/* Proportional zone [0.85..1.20] on [0.60..1.40] => left 31.25%, width 43.75% */}
                  <div
                    className="absolute top-0 bottom-0 bg-emerald-200"
                    style={{ left: "31.25%", width: "43.75%" }}
                  />
                  {meta.hasData && cohort12mSummary.totalActualDefaultD > 0 && (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow"
                      style={{
                        left: `calc(${ratioPositionPct}% - 7px)`,
                        backgroundColor: primaryColor,
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Kartu Kepatuhan Syariah & Model Governance */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden">
          <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-1.5 h-5 rounded-full flex-shrink-0"
                style={{ backgroundColor: primaryColor }}
              />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                3. Kartu Kepatuhan Syariah &amp; Model Governance (DPS / Big 4
                Ready)
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-slate-700 bg-white border border-slate-300 shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>

              <button
                type="button"
                onClick={handleExportExcel}
                disabled={isExporting || !meta.hasData}
                style={{ backgroundColor: primaryButtonColor }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {isExporting
                  ? "Mengunduh..."
                  : "Export Kertas Kerja Audit PD (.XLSX)"}
              </button>

              <Link
                href={`/modul-dashboard/dashboard-pd-backtesting-binomial-traffic-light?tanggalFilter=${encodeURIComponent(
                  meta.tanggalPosisiData
                )}`}
                style={{ backgroundColor: secondaryButtonColor }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all"
              >
                <span>Lihat Detail Bucket RED (Tab 2)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={handleRefreshSnapshot}
                disabled={isBusyRefreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-slate-700 bg-white border border-slate-300 shadow-xs hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isBusyRefreshing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>
                  {isBusyRefreshing ? "Memperbarui..." : "Refresh Snapshot"}
                </span>
              </button>
            </div>
          </div>

          {!meta.hasData ? (
            <div className="p-5">
              <div className="w-full py-8 px-4 flex items-center justify-center text-sm font-medium text-slate-500 border border-dashed border-slate-200 rounded-xl bg-slate-50/70 text-center">
                Data kepatuhan Syariah &amp; governance tidak tersedia untuk
                periode dan mode df yang dipilih.
              </div>
            </div>
          ) : (
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Governance 1: Bebas Riba & Gharar */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Bebas Riba &amp; Gharar
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                    {shariaGovernance.realSectorProbabilityOnly
                      ? "TERVERIFIKASI"
                      : "PERLU REVIEW"}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {shariaGovernance.realSectorNote}
                </p>
              </div>

              {/* Governance 2: Zero-Impact General Ledger */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Lock className="w-4 h-4 text-emerald-600" />
                    Zero-Impact General Ledger
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                    {shariaGovernance.readOnlyZeroGlImpact
                      ? "READ-ONLY"
                      : "MUTASI GL"}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {shariaGovernance.glImpactNote}
                </p>
              </div>

              {/* Governance 3: Keadilan Bagi Hasil */}
              <div
                className={`rounded-xl border p-4 space-y-2 ${fairnessStyle.rowBg}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Scale className="w-4 h-4 text-emerald-700" />
                    Keadilan Bagi Hasil
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${fairnessStyle.badge}`}
                  >
                    {shariaGovernance.profitSharingFairnessStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {shariaGovernance.fairnessNote}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer — Catatan Audit Eksekutif */}
        <div
          className="bg-white rounded-xl border border-slate-200/80 border-l-4 p-4 flex items-start gap-3.5 shadow-sm"
          style={{ borderLeftColor: primaryColor }}
        >
          <div className="p-2 rounded-lg bg-amber-50 text-amber-600 flex-shrink-0 mt-0.5">
            <AlertTriangle className="w-5 h-5" strokeWidth={2} />
          </div>
          <p className="text-sm text-slate-700 font-medium leading-relaxed">
            <span className="font-bold text-slate-900">
              * CATATAN AUDIT EKSEKUTIF:
            </span>{" "}
            Ringkasan eksekutif ini menyatukan uji kesesuaian global
            Hosmer-Lemeshow (threshold &alpha; = 0,05), agregasi uji binomial
            per bucket risiko, serta verifikasi kepatuhan Syariah (bebas unsur
            bunga majemuk, mode analitik read-only tanpa mutasi General Ledger,
            dan rasio keadilan bagi hasil deposan).
          </p>
        </div>
        {/* Centered Modal Popup for Refresh Snapshot */}
        {(isBusyRefreshing || refreshFeedback) && (
          <div
            role="dialog"
            aria-modal="true"
            aria-live="polite"
            onClick={() => {
              if (!isBusyRefreshing) setRefreshFeedback(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-2xl bg-white shadow-2xl border p-6 text-center relative ${isBusyRefreshing
                ? "border-sky-200"
                : refreshFeedback?.type === "success"
                  ? "border-emerald-200"
                  : "border-rose-200"
                }`}
            >
              {isBusyRefreshing ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900">
                    Memperbarui Snapshot...
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sedang menjalankan proses refresh untuk periode{" "}
                    <span className="font-semibold text-slate-800">
                      {meta.tanggalPosisiData}
                    </span>{" "}
                    ({meta.dfMode}). Mohon tunggu...
                  </p>
                </div>
              ) : refreshFeedback ? (
                <>
                  <button
                    type="button"
                    onClick={() => setRefreshFeedback(null)}
                    aria-label="Tutup popup"
                    className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex flex-col items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${refreshFeedback.type === "success"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-rose-50 text-rose-600"
                        }`}
                    >
                      {refreshFeedback.type === "success" ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <ShieldAlert className="w-6 h-6" />
                      )}
                    </div>
                    <h4 className="text-base font-bold text-slate-900">
                      {refreshFeedback.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {refreshFeedback.text}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRefreshFeedback(null)}
                      style={
                        refreshFeedback.type === "success"
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                      className={`mt-2 px-6 py-2 rounded-lg text-xs font-bold text-white shadow-sm hover:brightness-110 transition-all cursor-pointer ${refreshFeedback.type === "error" ? "bg-rose-600" : ""
                        }`}
                    >
                      OK
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
