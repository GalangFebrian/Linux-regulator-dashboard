"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  BinomialBucketRow,
  BinomialTrafficLightDashboardData,
  TrafficLightStatus,
} from "@/lib/dashboard-pd-backtesting-binomial-traffic-light/types/binomialTrafficLight";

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

const formatPValue = (value: number) => value.toFixed(4).replace(".", ",");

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

function getDefaultSelectedBucket(rows: BinomialBucketRow[]): string {
  const redRow = rows.find((r) => r.trafficLightStatus === "RED");
  if (redRow) return redRow.ratingBucket;
  const amberRow = rows.find((r) => r.trafficLightStatus === "AMBER");
  if (amberRow) return amberRow.ratingBucket;
  return rows[0]?.ratingBucket || "BUCKET_1";
}

function getTrafficLightBadgeStyle(status: TrafficLightStatus): string {
  switch (status) {
    case "RED":
      return "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25";
    case "AMBER":
      return "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/25";
    case "GREEN":
    default:
      return "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20";
  }
}

function getTrafficLightDotStyle(status: TrafficLightStatus): string {
  switch (status) {
    case "RED":
      return "bg-rose-600";
    case "AMBER":
      return "bg-amber-500";
    case "GREEN":
    default:
      return "bg-emerald-600";
  }
}

function getBucketCardLeftAccent(row: BinomialBucketRow): string {
  if (row.trafficLightStatus === "RED") return "border-l-rose-500";
  if (row.trafficLightStatus === "AMBER") return "border-l-amber-500";
  if (row.shariaConservatismFlag === "OVER-CONSERVATIVE") {
    return "border-l-indigo-500";
  }
  return "border-l-emerald-500";
}

function getShariaLabelAndStyle(row: BinomialBucketRow): {
  label: string;
  className: string;
} {
  if (row.shariaConservatismFlag === "OVER-CONSERVATIVE") {
    return {
      label: "Over-Cons.!",
      className: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/25",
    };
  }
  if (row.trafficLightStatus === "RED") {
    return {
      label: "Understated",
      className: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25",
    };
  }
  if (row.trafficLightStatus === "AMBER") {
    return {
      label: "Pantau",
      className: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/25",
    };
  }
  return {
    label: "Proporsional",
    className: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  };
}

function getActualBarColor(row: BinomialBucketRow): string {
  if (row.trafficLightStatus === "RED") return "#e11d48";
  if (row.trafficLightStatus === "AMBER") return "#f59e0b";
  if (row.shariaConservatismFlag === "OVER-CONSERVATIVE") return "#6366f1";
  return "#10b981";
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: BinomialBucketRow;
  }>;
  primaryColor: string;
}

function BinomialChartTooltip({
  active,
  payload,
  primaryColor,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const shariaInfo = getShariaLabelAndStyle(row);

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-xl p-3.5 text-xs text-slate-800 max-w-xs">
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
        <span className="font-bold text-slate-900">{row.ratingBucket}</span>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getTrafficLightBadgeStyle(
            row.trafficLightStatus
          )}`}
        >
          {row.trafficLightStatus}
        </span>
      </div>
      <div className="space-y-1.5 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Populasi Stage 1 (Ng):</span>
          <span className="font-bold text-slate-900">
            {formatInteger(row.totalObligorN)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Prediksi Default (Eg):</span>
          <span className="font-bold" style={{ color: primaryColor }}>
            {formatDecimal(row.expectedDefaultE)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Realisasi Aktual (Dg):</span>
          <span className="font-bold text-slate-900">
            {formatInteger(row.actualDefaultD)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Selisih (D - E):</span>
          <span
            className={`font-bold ${row.varianceDefaultCount > 0
              ? "text-rose-600"
              : "text-emerald-600"
              }`}
          >
            {formatSignedDecimal(row.varianceDefaultCount)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">PD vs ODR:</span>
          <span className="font-bold text-slate-800">
            {formatDecimal(row.avgPredictedPdPct)}% vs{" "}
            {formatDecimal(row.observedDefaultRatePct)}% (
            {formatSignedDecimal(row.varianceRateBps, 0)} bps)
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">P-Val (1-Tail / 2-Tail):</span>
          <span className="font-mono font-bold text-slate-800">
            {formatPValue(row.pValueOneTailed)} /{" "}
            {formatPValue(row.pValueTwoTailed)}
          </span>
        </div>
        <div className="flex justify-between gap-4 items-center">
          <span className="text-slate-500">Keadilan Bagi Hasil:</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${shariaInfo.className}`}
          >
            {shariaInfo.label}
          </span>
        </div>
      </div>
      <p className="mt-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-600 leading-snug">
        {row.kesimpulanUji}
      </p>
    </div>
  );
}

export default function BinomialTrafficLightView({
  data,
}: {
  data: BinomialTrafficLightDashboardData;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { meta, summary, rows, diagnostics, theme } = data;

  const primaryColor = theme?.color_bg_header || "#287397";
  const headerTextColor = theme?.color_text_primary || "#ffffff";
  const primaryButtonColor = theme?.color_btn_dwnld || primaryColor;
  const secondaryButtonColor = theme?.color_btn_fltr_reprt || "#0f766e";

  const [selectedBucketState, setSelectedBucketState] = useState<string>(() =>
    getDefaultSelectedBucket(rows)
  );
  const [exportingMode, setExportingMode] = useState<
    "segment" | "bucket" | null
  >(null);

  const selectedBucket = useMemo(() => {
    return rows.some((r) => r.ratingBucket === selectedBucketState)
      ? selectedBucketState
      : getDefaultSelectedBucket(rows);
  }, [rows, selectedBucketState]);

  const updateFilters = (nextDate: string, nextSegment: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextDate) params.set("tanggalFilter", nextDate);
    if (nextSegment) params.set("segmen", nextSegment);
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newDate = e.target.value;
    if (newDate) {
      updateFilters(newDate, meta.segmenProduk);
    }
  };

  const handleSegmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newSegment = e.target.value;
    if (newSegment) {
      updateFilters(meta.tanggalPosisiData, newSegment);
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

  const handleExportExcel = async (bucketParam?: string) => {
    const mode = bucketParam ? "bucket" : "segment";
    setExportingMode(mode);
    try {
      const params = new URLSearchParams();
      params.set("tanggalFilter", meta.tanggalPosisiData);
      params.set("segmen", meta.segmenProduk);
      if (bucketParam) {
        params.set("bucket", bucketParam);
      }

      const res = await fetch(
        `/api/dashboard/dashboard-pd-backtesting-binomial-traffic-light?${params.toString()}`
      );
      if (!res.ok) throw new Error("Gagal mengunduh file Excel");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const suffix = bucketParam ? `_${bucketParam}` : "";
      const dateCompact = meta.tanggalPosisiData.replace(/-/g, "");
      const safeSegment = meta.segmenLabel.replace(/[^A-Za-z0-9]+/g, "_");
      a.download = `Audit_Binomial_${safeSegment}${suffix}_${dateCompact}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error("Failed to export binomial matrix excel:", err);
      alert("Terjadi kesalahan saat mengunduh Kertas Kerja Audit Excel.");
    } finally {
      setExportingMode(null);
    }
  };

  const monotonicityAnomalies = useMemo(() => {
    const anomalies: string[] = [];
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].observedDefaultRatePct < rows[i - 1].observedDefaultRatePct) {
        anomalies.push(
          `${rows[i].ratingBucket} (${formatDecimal(
            rows[i].observedDefaultRatePct
          )}%) < ${rows[i - 1].ratingBucket} (${formatDecimal(
            rows[i - 1].observedDefaultRatePct
          )}%)`
        );
      }
    }
    return anomalies;
  }, [rows]);

  const statusHeadline = useMemo(() => {
    if (rows.length === 0) {
      return "TIDAK ADA DATA";
    }
    if (summary.statusCounts.red > 0) {
      return `${summary.statusCounts.red} RED BUCKET`;
    }
    if (summary.statusCounts.amber > 0) {
      return `${summary.statusCounts.amber} AMBER BUCKET`;
    }
    return "ALL GREEN";
  }, [rows.length, summary.statusCounts]);

  const complianceCardTheme = useMemo(() => {
    if (rows.length === 0) {
      return {
        topBar: "bg-slate-400",
        cardTint: "bg-white",
        iconBg: "bg-slate-100 text-slate-600",
        titleColor: "text-slate-500",
        valueColor: "text-slate-700",
      };
    }
    if (summary.statusCounts.red > 0) {
      return {
        topBar: "bg-rose-500",
        cardTint: "bg-gradient-to-br from-white to-rose-50/50",
        iconBg: "bg-rose-100 text-rose-700",
        titleColor: "text-rose-700",
        valueColor: "text-rose-700",
      };
    }
    if (summary.statusCounts.amber > 0) {
      return {
        topBar: "bg-amber-500",
        cardTint: "bg-gradient-to-br from-white to-amber-50/50",
        iconBg: "bg-amber-100 text-amber-700",
        titleColor: "text-amber-700",
        valueColor: "text-amber-700",
      };
    }
    return {
      topBar: "bg-emerald-500",
      cardTint: "bg-gradient-to-br from-white to-emerald-50/50",
      iconBg: "bg-emerald-100 text-emerald-700",
      titleColor: "text-emerald-700",
      valueColor: "text-emerald-700",
    };
  }, [rows.length, summary.statusCounts]);

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-slate-50 via-[#f2f6fa] to-slate-100/90 p-4 md:p-5 font-sans text-slate-800">
      <div className="w-full space-y-5">
        {/* Header Section — selaras dengan tema aktif & pola dashboard sebelumnya */}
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
                BINOMIAL TRAFFIC LIGHT MATRIX (GRANULAR PER BUCKET)
              </h2>
            </div>

            {/* Filter Minimalis (BR-BIN-03): Periode Validasi T0 & Segmen Produk */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-shrink-0">
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 rounded-lg px-2.5 py-1.5">
                <span className="text-xs font-semibold opacity-95 whitespace-nowrap">
                  Periode Validasi (T0):
                </span>
                <div className="flex items-center bg-white text-slate-800 px-2 py-1 rounded-md text-xs font-bold shadow-sm">
                  <input
                    type="date"
                    value={meta.tanggalPosisiData}
                    onChange={handleDateChange}
                    aria-label="Periode Validasi T0"
                    className="bg-transparent outline-none cursor-pointer text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 rounded-lg px-2.5 py-1.5">
                <span className="text-xs font-semibold opacity-95 whitespace-nowrap">
                  Segmen Produk:
                </span>
                <div className="flex items-center bg-white text-slate-800 px-2 py-1 rounded-md text-xs font-bold shadow-sm">
                  <select
                    value={meta.segmenProduk}
                    onChange={handleSegmentChange}
                    aria-label="Segmen Produk"
                    className="bg-transparent outline-none cursor-pointer text-slate-800 font-bold pr-1 max-w-[180px] xl:max-w-[220px]"
                  >
                    {meta.availableSegments.map((seg) => (
                      <option
                        key={seg.id}
                        value={seg.id}
                        className="text-slate-800"
                      >
                        {seg.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Metadata Cohort Origin & Segment Traffic Light Strip */}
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
                Cohort Origin:{" "}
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

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="text-slate-500 mr-1 uppercase tracking-wider text-[11px]">
              Status Segmen:
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              {summary.statusCounts.green} GREEN
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/25">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              {summary.statusCounts.amber} AMBER
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25">
              <span className="w-2 h-2 rounded-full bg-rose-600" />
              {summary.statusCounts.red} RED
            </span>
            {summary.statusCounts.overConservative > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/25">
                <Scale className="w-3.5 h-3.5" />
                {summary.statusCounts.overConservative} OVER-CONSERVATIVE
              </span>
            )}
          </div>
        </div>

        {/* Executive KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1 */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
            <div className="h-1 w-full" style={{ backgroundColor: primaryColor }} />
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Total Populasi Stage 1 (N)
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                  {formatInteger(summary.totalObligorN)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Fasilitas Performing T-12
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700 flex-shrink-0">
                <Users className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
            <div className="h-1 w-full bg-sky-600" />
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Prediksi (E) vs Aktual (D)
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                  {formatDecimal(summary.totalExpectedDefaultE)}{" "}
                  <span className="text-sm font-semibold text-slate-400">
                    vs
                  </span>{" "}
                  {formatInteger(summary.totalActualDefaultD)}
                </p>
                <div className="mt-1.5">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${summary.totalVarianceDMinusE > 0
                      ? "bg-rose-50 text-rose-700"
                      : "bg-emerald-50 text-emerald-700"
                      }`}
                  >
                    Selisih: {formatSignedDecimal(summary.totalVarianceDMinusE)}{" "}
                    fasilitas
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-cyan-50 text-cyan-700 flex-shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col">
            <div className="h-1 w-full bg-indigo-600" />
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Weighted PD vs ODR
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                  {formatDecimal(summary.weightedAvgPdPct)}%{" "}
                  <span className="text-sm font-semibold text-slate-400">
                    vs
                  </span>{" "}
                  {formatDecimal(summary.weightedOdrPct)}%
                </p>
                <div className="mt-1.5">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${summary.varianceRateBps > 0
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-emerald-700"
                      }`}
                  >
                    Deviasi: {formatSignedDecimal(summary.varianceRateBps)} bps
                  </span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 flex-shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Card 4 */}
          <div
            className={`${complianceCardTheme.cardTint} rounded-xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col`}
          >
            <div className={`h-1 w-full ${complianceCardTheme.topBar}`} />
            <div className="p-4 flex items-start justify-between gap-3">
              <div>
                <p
                  className={`text-[11px] font-bold uppercase tracking-wider ${complianceCardTheme.titleColor}`}
                >
                  Status Kepatuhan Segmen
                </p>
                <p
                  className={`text-2xl font-extrabold mt-1.5 ${complianceCardTheme.valueColor}`}
                >
                  {statusHeadline}
                </p>
                <p className="text-xs font-medium text-slate-600 mt-1">
                  {summary.statusCounts.green} Green •{" "}
                  {summary.statusCounts.amber} Amber •{" "}
                  {summary.statusCounts.red} Red
                </p>
              </div>
              <div
                className={`p-2.5 rounded-xl flex-shrink-0 ${complianceCardTheme.iconBg}`}
              >
                {summary.statusCounts.red > 0 ||
                  summary.statusCounts.amber > 0 ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Matriks Uji Binomial per Rating Bucket */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden">
          <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="w-1.5 h-5 rounded-full flex-shrink-0"
                style={{ backgroundColor: primaryColor }}
              />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                1. Matriks Uji Binomial per Rating Bucket (Segmen:{" "}
                {meta.segmenLabel})
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Klik baris bucket untuk target Export Detail Rekening (.XLSX)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs md:text-sm border-collapse whitespace-nowrap tabular-nums">
              <thead>
                <tr
                  style={{
                    backgroundColor: primaryColor,
                    color: headerTextColor,
                  }}
                >
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-left">
                    Rating Bucket
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    Pop. (Ng)
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    Prediksi Def (Eg)
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    Aktual Def (Dg)
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    Selisih (D - E)
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    Rata-rata PD (PDg)
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    Realisasi ODR (ODRg)
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    P-Value One-Tail*
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-right">
                    P-Value Two-Tail**
                  </th>
                  <th className="py-3 px-3.5 font-bold border-r border-white/15 text-center">
                    Traffic Light (Modal/OJK)
                  </th>
                  <th className="py-3 px-3.5 font-bold text-center">
                    Keadilan Bagi Hasil
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="py-10 px-4 text-center text-sm font-semibold text-slate-500 border-b border-slate-200 bg-slate-50/40"
                    >
                      Data Tidak Tersedia untuk periode dan segmen yang dipilih.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => {
                    const isSelected = row.ratingBucket === selectedBucket;
                    const shariaBadge = getShariaLabelAndStyle(row);

                    return (
                      <tr
                        key={row.ratingBucket}
                        onClick={() => setSelectedBucketState(row.ratingBucket)}
                        title={row.kesimpulanUji}
                        className={`cursor-pointer border-b border-slate-100 transition-colors ${isSelected
                          ? "bg-sky-50/90 ring-1 ring-inset ring-sky-400"
                          : idx % 2 === 0
                            ? "bg-white hover:bg-sky-50/50"
                            : "bg-slate-50/60 hover:bg-sky-50/50"
                          }`}
                      >
                        <td className="py-2.5 px-3.5 font-bold text-slate-900 text-left">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${getTrafficLightDotStyle(
                                row.trafficLightStatus
                              )}`}
                            />
                            <span>{row.ratingBucket}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-semibold text-slate-700">
                          {formatInteger(row.totalObligorN)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-semibold text-slate-700">
                          {formatDecimal(row.expectedDefaultE)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-bold text-slate-900">
                          {formatInteger(row.actualDefaultD)}
                        </td>
                        <td
                          className={`py-2.5 px-3.5 text-right font-bold ${row.varianceDefaultCount > 0
                            ? "text-rose-600"
                            : row.varianceDefaultCount < 0
                              ? "text-emerald-600"
                              : "text-slate-700"
                            }`}
                        >
                          {formatSignedDecimal(row.varianceDefaultCount)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-semibold text-slate-700">
                          {formatDecimal(row.avgPredictedPdPct)} %
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-bold text-slate-900">
                          {formatDecimal(row.observedDefaultRatePct)} %
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-700">
                          {formatPValue(row.pValueOneTailed)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-700">
                          {formatPValue(row.pValueTwoTailed)}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${getTrafficLightBadgeStyle(
                              row.trafficLightStatus
                            )}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${getTrafficLightDotStyle(
                                row.trafficLightStatus
                              )}`}
                            />
                            {row.trafficLightStatus}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${shariaBadge.className}`}
                          >
                            {row.shariaConservatismFlag ===
                              "OVER-CONSERVATIVE" && (
                                <Scale className="w-3 h-3" />
                              )}
                            {shariaBadge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white font-bold">
                  <td className="py-3 px-3.5 text-left">TOTAL (WEIGHTED)</td>
                  <td className="py-3 px-3.5 text-right">
                    {formatInteger(summary.totalObligorN)}
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    {formatDecimal(summary.totalExpectedDefaultE)}
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    {formatInteger(summary.totalActualDefaultD)}
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    {formatSignedDecimal(summary.totalVarianceDMinusE)}
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    {formatDecimal(summary.weightedAvgPdPct)} %
                  </td>
                  <td className="py-3 px-3.5 text-right">
                    {formatDecimal(summary.weightedOdrPct)} %
                  </td>
                  <td className="py-3 px-3.5 text-right text-slate-400">-</td>
                  <td className="py-3 px-3.5 text-right text-slate-400">-</td>
                  <td className="py-3 px-3.5 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${rows.length === 0
                        ? "bg-slate-700 text-slate-200"
                        : summary.statusCounts.red > 0
                          ? "bg-rose-600 text-white"
                          : summary.statusCounts.amber > 0
                            ? "bg-amber-400 text-slate-950"
                            : "bg-emerald-600 text-white"
                        }`}
                    >
                      {statusHeadline}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    {rows.length === 0
                      ? "-"
                      : summary.statusCounts.red > 0 ||
                        summary.statusCounts.amber > 0 ||
                        summary.statusCounts.overConservative > 0
                        ? "Review"
                        : "Proporsional"}
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-200 text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p>
                  <span className="font-bold text-slate-800">
                    * One-Tailed (Upper):
                  </span>{" "}
                  Uji Underestimation &rarr; GREEN (&gt; 0,05), AMBER (0,01 -
                  0,05), RED (&le; 0,01).
                </p>
                <p>
                  <span className="font-bold text-slate-800">
                    ** Two-Tailed:
                  </span>{" "}
                  Uji Over-Conservatism &rarr; Jika GREEN namun Two-Tail &le;
                  0,05 &amp; D &lt; E, ditandai Over-Conservative (Keadilan Bagi
                  Hasil Syariah).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Grouped Bar Chart (Eg vs Dg) & Ringkasan Monotonisitas */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden lg:col-span-2 flex flex-col">
            <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex items-center gap-2.5">
              <span
                className="w-1.5 h-5 rounded-full flex-shrink-0"
                style={{ backgroundColor: primaryColor }}
              />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                2. Grafik Komparasi Default Prediksi (Eg) vs Realisasi Aktual
                (Dg)
              </h3>
            </div>

            <div className="p-4 flex-1 flex flex-col">
              <p className="text-center text-xs text-slate-500 mb-3">
                Diurutkan menaik dari risiko terendah (BUCKET_1) ke tertinggi
                (BUCKET_5) untuk proteksi monotonisitas rank-ordering
              </p>
              <div className="h-[320px] w-full">
                {rows.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm font-medium text-slate-500 border border-dashed border-slate-200 rounded-lg bg-slate-50/70">
                    Data Tidak Tersedia
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={rows}
                      margin={{ top: 24, right: 20, left: 10, bottom: 10 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />
                      <XAxis
                        dataKey="ratingBucket"
                        tick={{
                          fontSize: 12,
                          fill: "#334155",
                          fontWeight: 700,
                        }}
                        axisLine={{ stroke: "#cbd5e1" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={
                          <BinomialChartTooltip primaryColor={primaryColor} />
                        }
                        cursor={{ fill: "rgba(226, 232, 240, 0.35)" }}
                      />
                      <Legend
                        iconType="circle"
                        wrapperStyle={{ fontSize: "12px", fontWeight: 600 }}
                      />
                      <Bar
                        dataKey="expectedDefaultE"
                        name="Prediksi Model PD (Eg)"
                        fill={primaryColor}
                        radius={[6, 6, 0, 0]}
                      >
                        <LabelList
                          dataKey="expectedDefaultE"
                          position="top"
                          formatter={(val: unknown) =>
                            formatDecimal(Number(val ?? 0), 1)
                          }
                          fill={primaryColor}
                          fontSize={11}
                          fontWeight="bold"
                        />
                      </Bar>
                      <Bar
                        dataKey="actualDefaultD"
                        name="Realisasi Default Aktual 12 Bulan (Dg)"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                      >
                        {rows.map((entry) => (
                          <Cell
                            key={entry.ratingBucket}
                            fill={getActualBarColor(entry)}
                          />
                        ))}
                        <LabelList
                          dataKey="actualDefaultD"
                          position="top"
                          formatter={(val: unknown) =>
                            formatInteger(Number(val ?? 0))
                          }
                          fill="#0f172a"
                          fontSize={11}
                          fontWeight="bold"
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Semantic Bar Color Legend */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{ backgroundColor: primaryColor }}
                  />
                  Prediksi PD (Eg)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  Aktual: Selaras (Green)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
                  Aktual: Pantau (Amber)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-600" />
                  Aktual: Bahaya (Red)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                  Aktual: Over-Conservative
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden lg:col-span-1 flex flex-col">
            <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex items-center gap-2.5">
              <span
                className="w-1.5 h-5 rounded-full flex-shrink-0"
                style={{ backgroundColor: primaryColor }}
              />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                Status &amp; Monotonisitas per Bucket
              </h3>
            </div>

            <div className="p-4 flex-1 flex flex-col">
              <div className="space-y-2.5 flex-1">
                {rows.length === 0 ? (
                  <div className="h-full min-h-[180px] flex items-center justify-center text-xs font-medium text-slate-500 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/70 p-4">
                    Belum ada data bucket untuk dianalisis.
                  </div>
                ) : (
                  rows.map((row) => {
                    const isSelected = row.ratingBucket === selectedBucket;
                    let statusText = "Selaras";
                    if (row.trafficLightStatus === "RED") {
                      statusText = `BAHAYA: Aktual ${formatSignedDecimal(
                        row.varianceDefaultCount,
                        0
                      )} (p=${row.pValueOneTailed.toFixed(4)})`;
                    } else if (row.trafficLightStatus === "AMBER") {
                      statusText = `Aktual ${formatSignedDecimal(
                        row.varianceDefaultCount,
                        0
                      )} di atas Prediksi`;
                    } else if (
                      row.shariaConservatismFlag === "OVER-CONSERVATIVE"
                    ) {
                      statusText = `Aman Modal | Over-Conservative ${formatSignedDecimal(
                        row.varianceDefaultCount,
                        0
                      )}`;
                    }

                    return (
                      <button
                        key={row.ratingBucket}
                        type="button"
                        onClick={() => setSelectedBucketState(row.ratingBucket)}
                        className={`w-full text-left p-3 rounded-lg border border-l-4 transition-all ${getBucketCardLeftAccent(
                          row
                        )} ${isSelected
                          ? "bg-sky-50/80 border-sky-300 ring-1 ring-sky-400 shadow-xs"
                          : "bg-slate-50/60 border-slate-200 hover:bg-white hover:shadow-xs"
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900">
                            {row.ratingBucket}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getTrafficLightBadgeStyle(
                              row.trafficLightStatus
                            )}`}
                          >
                            {row.trafficLightStatus}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1.5 flex justify-between tabular-nums">
                          <span>
                            Pred:{" "}
                            <strong className="text-slate-900">
                              {formatDecimal(row.expectedDefaultE, 1)}
                            </strong>{" "}
                            | Aktl:{" "}
                            <strong className="text-slate-900">
                              {formatInteger(row.actualDefaultD)}
                            </strong>
                          </span>
                          <span className="font-mono font-semibold text-slate-700">
                            ODR {formatDecimal(row.observedDefaultRatePct)}%
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-800 mt-1">
                          {statusText}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {rows.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100 text-xs">
                  {monotonicityAnomalies.length === 0 ? (
                    <div className="flex items-start gap-2 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
                      <span>
                        <strong>Rank-Ordering Monotonisitas Valid:</strong> ODR
                        aktual meningkat konsisten dari BUCKET_1 hingga
                        BUCKET_5.
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
                      <span>
                        <strong>Anomali Monotonisitas:</strong>{" "}
                        {monotonicityAnomalies.join("; ")}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Catatan Diagnostik Otomatis & Tombol Export Excel */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden">
          <div className="bg-slate-50/80 border-b border-slate-200 px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-1.5 h-5 rounded-full flex-shrink-0"
                style={{ backgroundColor: primaryColor }}
              />
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wide">
                Catatan Diagnostik Otomatis (Segmen {meta.segmenLabel})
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
                onClick={() => handleExportExcel()}
                disabled={exportingMode !== null}
                style={{
                  backgroundColor: primaryButtonColor,
                  color: "#ffffff",
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold shadow-sm hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {exportingMode === "segment"
                  ? "Mengunduh..."
                  : `Export Audit Segmen ${meta.segmenLabel} (.XLSX)`}
              </button>

              <button
                type="button"
                onClick={() => handleExportExcel(selectedBucket)}
                disabled={exportingMode !== null || rows.length === 0}
                style={{
                  backgroundColor: secondaryButtonColor,
                  color: "#ffffff",
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold shadow-sm hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                {exportingMode === "bucket"
                  ? "Mengunduh..."
                  : `Export Detail Rekening ${selectedBucket} (.XLSX)`}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            {diagnostics.map((note, index) => {
              let rowStyle =
                "bg-emerald-50/60 border-emerald-200 border-l-emerald-600";
              let badgeClass =
                "bg-emerald-100 text-emerald-800 border-emerald-300";

              if (note.type === "PRIORITAS") {
                rowStyle = "bg-rose-50/60 border-rose-200 border-l-rose-600";
                badgeClass = "bg-rose-100 text-rose-800 border-rose-300";
              } else if (note.type === "PERHATIAN") {
                rowStyle =
                  "bg-amber-50/60 border-amber-200 border-l-amber-500";
                badgeClass = "bg-amber-100 text-amber-800 border-amber-300";
              } else if (note.type === "SYARIAH") {
                rowStyle =
                  "bg-indigo-50/60 border-indigo-200 border-l-indigo-600";
                badgeClass = "bg-indigo-100 text-indigo-800 border-indigo-300";
              } else if (note.type === "INFO") {
                rowStyle = "bg-slate-50 border-slate-200 border-l-slate-400";
                badgeClass = "bg-slate-200 text-slate-700 border-slate-300";
              }

              return (
                <div
                  key={`${note.type}-${note.bucket}-${index}`}
                  className={`flex flex-col sm:flex-row sm:items-start gap-2.5 p-3.5 rounded-lg border border-l-4 text-xs md:text-sm ${rowStyle}`}
                >
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase flex-shrink-0 w-fit ${badgeClass}`}
                  >
                    {note.type}
                  </span>
                  <p className="text-slate-700 leading-relaxed font-medium">
                    {note.message}
                  </p>
                </div>
              );
            })}
          </div>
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
            Matriks Binomial Traffic Light mengevaluasi akurasi PD Stage 1 per
            rating bucket dengan proteksi ganda: uji one-tailed (Basel/OJK)
            untuk mencegah under-provisioning modal dan uji two-tailed syariah
            untuk mendeteksi over-conservatism agar porsi bagi hasil nasabah
            deposan tetap adil dan proporsional. Baris TOTAL menggunakan
            rata-rata tertimbang populasi (weighted average).
          </p>
        </div>
      </div>
    </div>
  );
}
