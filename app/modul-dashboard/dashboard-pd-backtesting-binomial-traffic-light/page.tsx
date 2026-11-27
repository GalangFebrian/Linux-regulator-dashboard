import React from "react";
import BinomialTrafficLightView from "@/lib/dashboard-pd-backtesting-binomial-traffic-light/components/BinomialTrafficLightView";
import { getBinomialTrafficLightData } from "@/lib/dashboard-pd-backtesting-binomial-traffic-light/services/binomialTrafficLightDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "PD Backtesting — Binomial Traffic Light Matrix | Regulator Dashboard",
  description:
    "Dashboard Uji Binomial Granular per Rating Bucket (PSAK 413 Syariah)",
};

export default async function DashboardPdBinomialTrafficLightPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const tanggalFilter =
    typeof params.tanggalFilter === "string" ? params.tanggalFilter : undefined;
  const segmen = typeof params.segmen === "string" ? params.segmen : undefined;

  const dashboardData = await getBinomialTrafficLightData(
    tanggalFilter,
    segmen
  );

  return <BinomialTrafficLightView data={dashboardData} />;
}
