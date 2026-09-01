import React, { Suspense } from "react";
import BiayaRestorasiUjrahView from "@/lib/laporan-biaya-restorasi-ujrah/components/BiayaRestorasiUjrahView";
import { getLaporanBiayaRestorasiUjrahFromDB, getThemeFromDB } from "@/lib/laporan-biaya-restorasi-ujrah/services/biayaRestorasiUjrahDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Biaya Restorasi & Ujrah | Regulator Dashboard",
  description: "Laporan Kalkulasi Biaya Restorasi Fisik & Ujrah Perbaikan",
};

export default async function LaporanBiayaRestorasiUjrahPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = await props.searchParams;
  const periodeStart = (searchParams.periodeStart as string) || "";
  const periodeEnd = (searchParams.periodeEnd as string) || "";

  const data = await getLaporanBiayaRestorasiUjrahFromDB(periodeStart, periodeEnd);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div className="p-8 text-center">Memuat data...</div>}>
        <BiayaRestorasiUjrahView initialData={data} initialTheme={initialTheme} />
      </Suspense>
    </main>
  );
}
