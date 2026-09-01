import React from "react";
import UjiHitungUlangView from "@/lib/laporan-uji-hitung-ulang/components/UjiHitungUlangView";
import { getLaporanUjiHitungUlangFromDB, getThemeFromDB } from "@/lib/laporan-uji-hitung-ulang/services/ujiHitungUlangDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Uji Hitung Ulang | Regulator Dashboard",
  description: "Laporan Uji Hitung Ulang & Rekalkulasi (Re-Computation Test)",
};

export default async function LaporanUjiHitungUlangPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === 'string' ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === 'string' ? resolvedParams.periodeEnd : undefined;
  const metode = typeof resolvedParams.metode === 'string' ? resolvedParams.metode : undefined;

  const data = await getLaporanUjiHitungUlangFromDB(periodeStart, periodeEnd, metode);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <UjiHitungUlangView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
