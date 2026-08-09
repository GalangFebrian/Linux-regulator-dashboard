import React from "react";
import LgdProjectionDashboardView from "../components/dashboard-lgd-projection-s1-s2/LgdProjectionDashboardView";
import { getLgdProjectionFilters, getLgdProjectionWatchlist, getLgdProjectionDonutData } from "../services/dashboard-lgd-projection-s1-s2/lgdProjectionDb.service";

export default async function DashboardLgdProjectionPage({ searchParams }: { searchParams: { akad?: string, date?: string } }) {
  const filters = await getLgdProjectionFilters();
  
  const selectedAkad = searchParams.akad || filters.akadList[0] || "ALL AKAD SYARIAH";
  const selectedDate = searchParams.date || filters.posisiData;
  
  const watchlistData = await getLgdProjectionWatchlist(selectedAkad, selectedDate);
  const donutData = await getLgdProjectionDonutData(selectedAkad, selectedDate);
  
  return <LgdProjectionDashboardView 
    initialData={filters} 
    initialWatchlistData={watchlistData} 
    initialDonutData={donutData} 
  />;
}
