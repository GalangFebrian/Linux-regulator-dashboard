import React from "react";
import Observasi12BulanView from "@/report/components/laporan-observasi-12-bulan/Observasi12BulanView";
import { getLaporanObservasi12BulanFromDB } from "@/report/services/laporan-observasi-12-bulan/observasi12BulanDb.service";

export const metadata = {
  title: "Laporan Observasi 12 Bulan | Regulator Dashboard",
  description: "Laporan Rekonsiliasi Penutupan Jendela Observasi 12 Bulan",
};

export default async function LaporanObservasi12BulanPage({ searchParams }: { searchParams: Promise<{ date?: string, cetakDate?: string }> }) {
  const params = await searchParams;
  const data = await getLaporanObservasi12BulanFromDB(params.date, params.cetakDate);

  return (
    <main className="min-h-screen bg-gray-100">
      <Observasi12BulanView initialData={data} />
    </main>
  );
}
