import { getLaporanLgdFloorDashboardFromDB, getThemeFromDB } from "@/lib/dashboard-lgd-floor/services/lgdFloorDashboardDb.service";
import LgdFloorDashboardView from "@/lib/dashboard-lgd-floor/components/LgdFloorDashboardView";

export const dynamic = "force-dynamic";

export default async function DashboardLgdFloorPage({
  searchParams,
}: {
  searchParams: Promise<{
    tanggal?: string;
    segmen?: string;
    akad?: string;
    status?: string;
    search?: string;
  }>;
}) {
  const params = await searchParams;
  const data = await getLaporanLgdFloorDashboardFromDB({
    tanggal: typeof params.tanggal === "string" ? params.tanggal : undefined,
    segmen: typeof params.segmen === "string" ? params.segmen : undefined,
    akad: typeof params.akad === "string" ? params.akad : undefined,
    status: typeof params.status === "string" ? params.status : undefined,
    search: typeof params.search === "string" ? params.search : undefined,
  });
  const initialTheme = await getThemeFromDB();
  return <LgdFloorDashboardView initialData={data} initialTheme={initialTheme} />;
}

