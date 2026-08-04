import { getLaporanJurnalCkpnSyariahFromDB, getDefaultPeriode } from "./services/jurnalCkpnSyariahDb.service";
import JurnalCkpnSyariahView from "./components/JurnalCkpnSyariahView";

export default async function LaporanRekonsiliasiDeltaCkpnPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeParam = typeof resolvedSearchParams.periode === 'string' ? resolvedSearchParams.periode : undefined;
  const akadParam = typeof resolvedSearchParams.akad === 'string' ? resolvedSearchParams.akad : undefined;
  const aksiParam = typeof resolvedSearchParams.aksi === 'string' ? resolvedSearchParams.aksi : undefined;
  const searchParam = typeof resolvedSearchParams.search === 'string' ? resolvedSearchParams.search : undefined;

  const defaultPeriode = await getDefaultPeriode();
  const periode = periodeParam || defaultPeriode;
  
  const data = await getLaporanJurnalCkpnSyariahFromDB(periode, false, "ALL", akadParam, aksiParam, searchParam);
  return <JurnalCkpnSyariahView initialData={data} initialAkad={akadParam} initialAksi={aksiParam} initialSearch={searchParam} />;
}
