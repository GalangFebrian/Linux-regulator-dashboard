import React, { Suspense } from "react";
import KlasifikasiKondisiView from "@/lib/laporan-klasifikasi-kondisi-aset/components/KlasifikasiKondisiView";
import { getLaporanKlasifikasiKondisiFromDB, getThemeFromDB } from "@/lib/laporan-klasifikasi-kondisi-aset/services/klasifikasiKondisiDb.service";

export const dynamic = "force-dynamic";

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
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <Suspense fallback={<div>Loading...</div>}>
        <KlasifikasiKondisiView initialData={data} initialTheme={initialTheme} />
      </Suspense>
    </main>
  );
}
