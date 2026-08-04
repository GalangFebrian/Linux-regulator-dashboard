import { getLaporanHaircutAgunanFromDB } from "./services/haircutAgunanDb.service";
import HaircutAgunanView from "./components/HaircutAgunanView";
import { getDefaultPeriode } from "@/app/(report)/laporan-rekonsiliasi-delta-ckpn/services/jurnalCkpnSyariahDb.service";

export default async function LaporanParameterHaircutAgunanPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const periodeParam = typeof resolvedSearchParams.periode === 'string' ? resolvedSearchParams.periode : undefined;
  const segmenParam = typeof resolvedSearchParams.segmen === 'string' ? resolvedSearchParams.segmen : undefined;
  const agunanParam = typeof resolvedSearchParams.agunan === 'string' ? resolvedSearchParams.agunan : undefined;
  
  const defaultPeriode = await getDefaultPeriode();
  const periode = periodeParam || defaultPeriode;
  
  const data = await getLaporanHaircutAgunanFromDB(periode, segmenParam, agunanParam);
  return <HaircutAgunanView initialData={data} initialSegmen={segmenParam} initialAgunan={agunanParam} />;
}
