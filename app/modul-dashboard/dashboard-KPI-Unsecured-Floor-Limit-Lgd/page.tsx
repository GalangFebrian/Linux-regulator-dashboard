import React from "react";
import UnsecuredFloorLimitLgdView from "@/lib/dashboard-KPI-Unsecured-Floor-Limit-Lgd/components/UnsecuredFloorLimitLgdView";
import { getDashboardUnsecuredFloorLimitLgdFromDB } from "@/lib/dashboard-KPI-Unsecured-Floor-Limit-Lgd/services/unsecuredFloorLimitLgdDb.service";

export const dynamic = "force-dynamic";

export default async function DashboardUnsecuredFloorLimitLgdPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const tanggalFilter = typeof params.tanggalFilter === 'string' ? params.tanggalFilter : undefined;
  const dashboardData = await getDashboardUnsecuredFloorLimitLgdFromDB(tanggalFilter);

  return <UnsecuredFloorLimitLgdView data={dashboardData} />;
}
