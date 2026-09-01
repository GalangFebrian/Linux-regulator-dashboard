import React, { Suspense } from "react";
import KepatuhanSyariahView from "@/lib/laporan-kepatuhan-syariah/components/KepatuhanSyariahView";
import { getLaporanKepatuhanSyariahFromDB, getThemeFromDB } from "@/lib/laporan-kepatuhan-syariah/services/kepatuhanSyariahDb.service";

export const dynamic = "force-dynamic";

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
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div className="p-8 text-center">Memuat data...</div>}>
        <KepatuhanSyariahView initialData={data} initialTheme={initialTheme} />
      </Suspense>
    </main>
  );
}
