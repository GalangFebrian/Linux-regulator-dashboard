import { getLaporanJurnalCkpnSyariahFromDB, getDefaultPeriode } from "@/report/services/laporan-rekonsiliasi-delta-ckpn/jurnalCkpnSyariahDb.service";
import JurnalCkpnSyariahView from "@/report/components/laporan-rekonsiliasi-delta-ckpn/JurnalCkpnSyariahView";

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
  return <JurnalCkpnSyariahView initialData={data} initialAkad={akadParam} initialAksi={aksiParam} initialSearch={searchParam} />;
}
