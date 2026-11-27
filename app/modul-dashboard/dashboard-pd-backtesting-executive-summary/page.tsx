import React from "react";
import ExecutivePdSummaryView from "@/lib/dashboard-pd-backtesting-executive-summary/components/ExecutivePdSummaryView";
import { getExecutivePdSummaryData } from "@/lib/dashboard-pd-backtesting-executive-summary/services/executivePdSummaryDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title:
    "PD Backtesting — Executive & Sharia Governance Summary | Regulator Dashboard",
  description:
    "Dashboard Ringkasan Eksekutif Kalibrasi PD & Tata Kelola Syariah (PSAK 413)",
};

export default async function DashboardPdBacktestingExecutiveSummaryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const tanggalFilter =
    typeof params.tanggalFilter === "string" ? params.tanggalFilter : undefined;
  const dfMode = typeof params.dfMode === "string" ? params.dfMode : undefined;

  const dashboardData = await getExecutivePdSummaryData(tanggalFilter, dfMode);

  return <ExecutivePdSummaryView data={dashboardData} />;
}
