import { getLaporanJurnalCkpnSyariahFromDB, getDefaultPeriode, getThemeFromDB } from "@/lib/laporan-rekonsiliasi-delta-ckpn/services/jurnalCkpnSyariahDb.service";
import JurnalCkpnSyariahView from "@/lib/laporan-rekonsiliasi-delta-ckpn/components/JurnalCkpnSyariahView";

export const dynamic = "force-dynamic";

export default async function LaporanRekonsiliasiDeltaCkpnPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeStartParam = typeof resolvedSearchParams.periodeStart === 'string' ? resolvedSearchParams.periodeStart : undefined;
  const periodeEndParam = typeof resolvedSearchParams.periodeEnd === 'string' ? resolvedSearchParams.periodeEnd : undefined;
  const akadParam = typeof resolvedSearchParams.akad === 'string' ? resolvedSearchParams.akad : undefined;
  const aksiParam = typeof resolvedSearchParams.aksi === 'string' ? resolvedSearchParams.aksi : undefined;
  const searchParam = typeof resolvedSearchParams.search === 'string' ? resolvedSearchParams.search : undefined;

  const defaultPeriode = await getDefaultPeriode();
  const periodeStart = periodeStartParam || defaultPeriode;
  const periodeEnd = periodeEndParam || defaultPeriode;

  const data = await getLaporanJurnalCkpnSyariahFromDB(periodeStart, periodeEnd, false, "ALL", akadParam, aksiParam, searchParam);
  const initialTheme = await getThemeFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <JurnalCkpnSyariahView initialData={data} initialAkad={akadParam} initialAksi={aksiParam} initialSearch={searchParam} initialTheme={initialTheme} />
    </main>
  );
}
