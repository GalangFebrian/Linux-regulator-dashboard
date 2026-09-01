import { getLaporanHaircutAgunanFromDB, getThemeFromDB } from "@/lib/laporan-parameter-haircut-agunan/services/haircutAgunanDb.service";
import HaircutAgunanView from "@/lib/laporan-parameter-haircut-agunan/components/HaircutAgunanView";

export const dynamic = "force-dynamic";

export default async function LaporanParameterHaircutAgunanPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;
  const segmenParam = typeof resolvedSearchParams.segmen === 'string' ? resolvedSearchParams.segmen : undefined;
  const agunanParam = typeof resolvedSearchParams.agunan === 'string' ? resolvedSearchParams.agunan : undefined;

  const data = await getLaporanHaircutAgunanFromDB(segmenParam, agunanParam);
  const initialTheme = await getThemeFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <HaircutAgunanView initialData={data} initialSegmen={segmenParam} initialAgunan={agunanParam} initialTheme={initialTheme} />
    </main>
  );
}
