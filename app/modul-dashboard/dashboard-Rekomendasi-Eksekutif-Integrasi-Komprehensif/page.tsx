import CKPNRekomenIntegrasiKomprehensifView from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/components/CKPNRekomenIntegrasiKomprehensifView";
import { getCKPNRekomenIntegrasiKomprehensifData, getThemeFromDB } from "@/lib/dashboard-Rekomendasi-Eksekutif-Integrasi-Komprehensif/services/ckpnRekomenIntegrasiKomprehensifDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard Master Executive: ECL / CKPN Framework",
  description: "Grand Master Dashboard ECL/CKPN (PSAK 413 Syariah)",
};

export default async function DashboardCKPNRekomenIntegrasiKomprehensifPage(props: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
  const searchParams = await props.searchParams;
  const data = await getCKPNRekomenIntegrasiKomprehensifData(searchParams);
  const initialTheme = await getThemeFromDB();
  return <CKPNRekomenIntegrasiKomprehensifView initialData={data} initialTheme={initialTheme} />;
}
