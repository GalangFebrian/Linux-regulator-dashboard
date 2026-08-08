import React, { Suspense } from "react";
import KlasifikasiKondisiView from "@/report/components/laporan-klasifikasi-kondisi-aset/KlasifikasiKondisiView";
import { getLaporanKlasifikasiKondisiFromDB } from "@/report/services/laporan-klasifikasi-kondisi-aset/klasifikasiKondisiDb.service";

export const metadata = {
  title: "Laporan Klasifikasi Kondisi Aset | Regulator Dashboard",
  description: "Laporan Klasifikasi Kondisi Aset (Condition Tagging)",
};

export default async function LaporanKlasifikasiKondisiAsetPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === "string" ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === "string" ? resolvedParams.periodeEnd : undefined;

  const data = await getLaporanKlasifikasiKondisiFromDB(periodeStart, periodeEnd);

  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div>Loading...</div>}>
        <KlasifikasiKondisiView initialData={data} />
      </Suspense>
    </main>
  );
}
