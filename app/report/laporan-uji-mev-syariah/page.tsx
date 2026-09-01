import React from "react";
import UjiMevSyariahView from "@/lib/laporan-uji-mev-syariah/components/UjiMevSyariahView";
import { getLaporanUjiMevSyariahFromDB, getThemeFromDB } from "@/lib/laporan-uji-mev-syariah/services/ujiMevSyariahDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Uji MEV & Discounting Syariah | Regulator Dashboard",
  description: "Laporan Uji MEV & Discounting Syariah (Forward-Looking Test)",
};

export default async function LaporanUjiMevSyariahPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === 'string' ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === 'string' ? resolvedParams.periodeEnd : undefined;
  const tanggalCetak = typeof resolvedParams.tanggalCetak === 'string' ? resolvedParams.tanggalCetak : undefined;

  const data = await getLaporanUjiMevSyariahFromDB(periodeStart, periodeEnd, tanggalCetak);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <UjiMevSyariahView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
