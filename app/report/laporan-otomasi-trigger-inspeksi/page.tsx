import React, { Suspense } from "react";
import OtomasiTriggerView from "@/lib/laporan-otomasi-trigger-inspeksi/components/OtomasiTriggerView";
import { getLaporanOtomasiTriggerFromDB, getThemeFromDB } from "@/lib/laporan-otomasi-trigger-inspeksi/services/otomasiTriggerDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Otomasi Trigger Inspeksi | Regulator Dashboard",
  description: "Laporan Otomasi Trigger Inspeksi Fisik (Asset Condition)",
};

export default async function LaporanOtomasiTriggerInspeksiPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === "string" ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === "string" ? resolvedParams.periodeEnd : undefined;

  const data = await getLaporanOtomasiTriggerFromDB(periodeStart, periodeEnd);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div>Loading...</div>}>
        <OtomasiTriggerView initialData={data} initialTheme={initialTheme} />
      </Suspense>
    </main>
  );
}
