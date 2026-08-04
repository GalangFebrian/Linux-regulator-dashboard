import { getLaporanLgdFloorDashboardFromDB } from "@/modul-dashboard/services/dashboard-lgd-floor/lgdFloorDashboardDb.service";
import LgdFloorDashboardView from "@/modul-dashboard/components/dashboard-lgd-floor/LgdFloorDashboardView";

export default async function DashboardLgdFloorPage() {
  const data = await getLaporanLgdFloorDashboardFromDB();
  return <LgdFloorDashboardView initialData={data} />;
}

