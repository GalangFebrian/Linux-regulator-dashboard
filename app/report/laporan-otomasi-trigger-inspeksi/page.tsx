import React, { Suspense } from "react";
import OtomasiTriggerView from "@/report/components/laporan-otomasi-trigger-inspeksi/OtomasiTriggerView";
import { getLaporanOtomasiTriggerFromDB } from "@/report/services/laporan-otomasi-trigger-inspeksi/otomasiTriggerDb.service";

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

  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div>Loading...</div>}>
        <OtomasiTriggerView initialData={data} />
      </Suspense>
    </main>
  );
}
