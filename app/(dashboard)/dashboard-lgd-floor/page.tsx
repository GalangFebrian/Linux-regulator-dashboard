import { getLaporanLgdFloorDashboardFromDB } from "./services/lgdFloorDashboardDb.service";
import LgdFloorDashboardView from "./components/LgdFloorDashboardView";

export default async function DashboardLgdFloorPage() {
  const data = await getLaporanLgdFloorDashboardFromDB();
  return <LgdFloorDashboardView initialData={data} />;
}

