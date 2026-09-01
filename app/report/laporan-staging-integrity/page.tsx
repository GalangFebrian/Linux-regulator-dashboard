import React from "react";
import StagingIntegrityView from "@/lib/laporan-staging-integrity/components/StagingIntegrityView";
import { getLaporanStagingIntegrityFromDB, getThemeFromDB } from "@/lib/laporan-staging-integrity/services/stagingIntegrityDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Staging Integrity | Regulator Dashboard",
  description: "Laporan Uji Integritas Alokasi Stage (Staging Integrity Test)",
};

export default async function LaporanStagingIntegrityPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === 'string' ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === 'string' ? resolvedParams.periodeEnd : undefined;

  const data = await getLaporanStagingIntegrityFromDB(periodeStart, periodeEnd);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <StagingIntegrityView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
