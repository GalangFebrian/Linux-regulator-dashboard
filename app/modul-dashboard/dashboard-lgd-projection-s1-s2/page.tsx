import React from "react";
import LgdProjectionDashboardView from "@/modul-dashboard/components/dashboard-lgd-projection-s1-s2/LgdProjectionDashboardView";
import { getLgdProjectionFilters, getLgdProjectionWatchlist, getLgdProjectionDonutData, getLgdProjectionChartBData, getLgdProjectionExecutiveSummary } from "@/modul-dashboard/services/dashboard-lgd-projection-s1-s2/lgdProjectionDb.service";
export const dynamic = 'force-dynamic';
export default async function DashboardLgdProjectionPage({ searchParams }: { searchParams: Promise<{ akad?: string, date?: string }> }) {
  const params = await searchParams;
  const filters = await getLgdProjectionFilters();
  const selectedAkad = params.akad || filters.akadList[0]?.sandi || "ALL";
  const selectedDate = params.date || filters.posisiData;
  const watchlistData = await getLgdProjectionWatchlist(selectedAkad, selectedDate);
  const donutData = await getLgdProjectionDonutData(selectedAkad, selectedDate);
  const chartBData = await getLgdProjectionChartBData(selectedAkad, selectedDate);
  const executiveSummary = await getLgdProjectionExecutiveSummary(selectedAkad, selectedDate);
  return <LgdProjectionDashboardView
    initialData={filters}
    initialWatchlistData={watchlistData}
    initialDonutData={donutData}
    initialChartBData={chartBData}
    initialExecutiveSummaryData={executiveSummary}
  />;
}