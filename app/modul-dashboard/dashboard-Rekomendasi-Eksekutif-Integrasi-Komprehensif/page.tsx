import ForwardLookingLgdKpiView from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/components/ForwardLookingLgdKpiView";
import { getForwardLookingLgdKpiData } from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/services/forwardLookingLgdKpiDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard Master Executive: ECL / CKPN Framework",
  description: "Grand Master Dashboard ECL/CKPN (PSAK 413 Syariah)",
};

export default async function DashboardForwardLookingLgdKpiPage(props: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
  const searchParams = await props.searchParams;
  const data = await getForwardLookingLgdKpiData(searchParams);
  return <ForwardLookingLgdKpiView initialData={data} />;
}
