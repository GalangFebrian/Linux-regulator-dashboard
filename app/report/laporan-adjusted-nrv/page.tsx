import React from "react";
import AdjustedNrvView from "@/lib/laporan-adjusted-nrv/components/AdjustedNrvView";
import { getLaporanAdjustedNrvFromDB, getThemeFromDB } from "@/lib/laporan-adjusted-nrv/services/adjustedNrvDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Adjusted NRV | Regulator Dashboard",
  description: "Laporan Final Penyesuaian Nilai Realisasi Bersih (Adjusted NRV)",
};

export default async function LaporanAdjustedNrvPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === 'string' ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === 'string' ? resolvedParams.periodeEnd : undefined;

  const data = await getLaporanAdjustedNrvFromDB(periodeStart, periodeEnd);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <AdjustedNrvView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
