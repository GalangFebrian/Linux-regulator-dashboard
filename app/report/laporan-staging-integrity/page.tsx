import React from "react";
import StagingIntegrityView from "@/report/components/laporan-staging-integrity/StagingIntegrityView";
import { getLaporanStagingIntegrityFromDB } from "@/report/services/laporan-staging-integrity/stagingIntegrityDb.service";

export const metadata = {
  title: "Laporan Staging Integrity | Regulator Dashboard",
  description: "Laporan Uji Integritas Alokasi Stage (Staging Integrity Test)",
};

export default async function LaporanStagingIntegrityPage() {
  const data = await getLaporanStagingIntegrityFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <StagingIntegrityView initialData={data} />
    </main>
  );
}
