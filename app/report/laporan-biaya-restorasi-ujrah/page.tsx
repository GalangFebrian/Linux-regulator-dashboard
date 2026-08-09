import React, { Suspense } from "react";
import BiayaRestorasiUjrahView from "@/report/components/laporan-biaya-restorasi-ujrah/BiayaRestorasiUjrahView";
import { getLaporanBiayaRestorasiUjrahFromDB } from "@/report/services/laporan-biaya-restorasi-ujrah/biayaRestorasiUjrahDb.service";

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

  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div className="p-8 text-center">Memuat data...</div>}>
        <BiayaRestorasiUjrahView initialData={data} />
      </Suspense>
    </main>
  );
}
