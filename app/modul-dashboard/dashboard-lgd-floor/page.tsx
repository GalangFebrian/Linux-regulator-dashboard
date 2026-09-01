import { getLaporanLgdFloorDashboardFromDB, getThemeFromDB } from "@/lib/dashboard-lgd-floor/services/lgdFloorDashboardDb.service";
import LgdFloorDashboardView from "@/lib/dashboard-lgd-floor/components/LgdFloorDashboardView";

export const dynamic = "force-dynamic";

export default async function DashboardLgdFloorPage() {
  const data = await getLaporanLgdFloorDashboardFromDB();
  const initialTheme = await getThemeFromDB();
  return <LgdFloorDashboardView initialData={data} initialTheme={initialTheme} />;
}

