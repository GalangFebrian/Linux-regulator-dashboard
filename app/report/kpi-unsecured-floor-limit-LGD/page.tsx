import React from "react";
import { getUnsecuredFloorLimitLgdFromDB, getThemeFromDB } from "@/lib/kpi-unsecured-floor-limit-LGD/services/unsecuredFloorLimitLgdDb.service";
import UnsecuredFloorLimitLgdView from "@/lib/kpi-unsecured-floor-limit-LGD/components/UnsecuredFloorLimitLgdView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Unsecured Floor Limit LGD | Regulator Dashboard",
  description: "FIXED REPORT KPI: UNSECURED FLOOR LIMIT LGD",
};

export default async function UnsecuredFloorLimitLgdPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  
  const search = typeof resolvedParams.search === 'string' ? resolvedParams.search : undefined;
  const tanggal = typeof resolvedParams.tanggal === 'string' ? resolvedParams.tanggal : undefined;

  const data = await getUnsecuredFloorLimitLgdFromDB(search, tanggal);
  const initialTheme = await getThemeFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <UnsecuredFloorLimitLgdView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
