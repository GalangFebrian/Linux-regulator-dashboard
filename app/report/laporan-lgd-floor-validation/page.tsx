import { getLaporanLgdFloorValidationFromDB, getThemeFromDB } from "@/lib/laporan-lgd-floor-validation/services/lgdFloorValidationDb.service";
import LgdFloorValidationView from "@/lib/laporan-lgd-floor-validation/components/LgdFloorValidationView";
import { getDefaultPeriode } from "@/lib/laporan-rekonsiliasi-delta-ckpn/services/jurnalCkpnSyariahDb.service";

export const dynamic = "force-dynamic";

export default async function LaporanLgdFloorValidationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeStartParam = typeof resolvedSearchParams.periodeStart === 'string' ? resolvedSearchParams.periodeStart : undefined;
  const periodeEndParam = typeof resolvedSearchParams.periodeEnd === 'string' ? resolvedSearchParams.periodeEnd : undefined;
  const akadParam = typeof resolvedSearchParams.akad === 'string' ? resolvedSearchParams.akad : "ALL";
  const searchParam = typeof resolvedSearchParams.search === 'string' ? resolvedSearchParams.search : "";
  const statusParam = typeof resolvedSearchParams.status === 'string' ? resolvedSearchParams.status : "ALL";

  const defaultPeriode = await getDefaultPeriode();
  const periodeStart = periodeStartParam || defaultPeriode;
  const periodeEnd = periodeEndParam || defaultPeriode;

  const data = await getLaporanLgdFloorValidationFromDB(periodeStart, periodeEnd, akadParam, searchParam, statusParam);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <LgdFloorValidationView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
