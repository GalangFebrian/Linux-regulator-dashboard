import React from "react";
import StagingIntegrityView from "@/report/components/laporan-staging-integrity/StagingIntegrityView";
import { getLaporanStagingIntegrityFromDB } from "@/report/services/laporan-staging-integrity/stagingIntegrityDb.service";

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

  return (
    <main className="min-h-screen bg-gray-100">
      <StagingIntegrityView initialData={data} />
    </main>
  );
}
