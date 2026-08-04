import { getLaporanHaircutAgunanFromDB } from "@/report/services/laporan-parameter-haircut-agunan/haircutAgunanDb.service";
import HaircutAgunanView from "@/report/components/laporan-parameter-haircut-agunan/HaircutAgunanView";

export default async function LaporanParameterHaircutAgunanPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const segmenParam = typeof resolvedSearchParams.segmen === 'string' ? resolvedSearchParams.segmen : undefined;
  const agunanParam = typeof resolvedSearchParams.agunan === 'string' ? resolvedSearchParams.agunan : undefined;

  const data = await getLaporanHaircutAgunanFromDB(segmenParam, agunanParam);
  return <HaircutAgunanView initialData={data} initialSegmen={segmenParam} initialAgunan={agunanParam} />;
}
