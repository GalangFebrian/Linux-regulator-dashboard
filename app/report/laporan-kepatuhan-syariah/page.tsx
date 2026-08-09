import React, { Suspense } from "react";
import KepatuhanSyariahView from "@/report/components/laporan-kepatuhan-syariah/KepatuhanSyariahView";
import { getLaporanKepatuhanSyariahFromDB } from "@/report/services/laporan-kepatuhan-syariah/kepatuhanSyariahDb.service";

export const metadata = {
  title: "Laporan Kepatuhan Syariah | Regulator Dashboard",
  description: "Laporan Identifikasi Halal & Kepatuhan Syariah (Sharia Compliance)",
};

export default async function LaporanKepatuhanSyariahPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = (resolvedParams.periodeStart as string) || "";
  const periodeEnd = (resolvedParams.periodeEnd as string) || "";

  const data = await getLaporanKepatuhanSyariahFromDB(periodeStart, periodeEnd);

  return (
    <main className="min-h-screen">
      <Suspense fallback={<div className="p-8 text-center">Memuat data...</div>}>
        <KepatuhanSyariahView initialData={data} />
      </Suspense>
    </main>
  );
}
