import React from "react";
import Observasi12BulanView from "@/lib/laporan-observasi-12-bulan/components/Observasi12BulanView";
import { getLaporanObservasi12BulanFromDB, getThemeFromDB } from "@/lib/laporan-observasi-12-bulan/services/observasi12BulanDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Observasi 12 Bulan | Regulator Dashboard",
  description: "Laporan Rekonsiliasi Penutupan Jendela Observasi 12 Bulan",
};

export default async function LaporanObservasi12BulanPage({ searchParams }: { searchParams: Promise<{ date?: string, cetakDate?: string }> }) {
  const params = await searchParams;
  const data = await getLaporanObservasi12BulanFromDB(params.date, params.cetakDate);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <Observasi12BulanView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
