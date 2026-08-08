import React from "react";
import Observasi12BulanView from "@/report/components/laporan-observasi-12-bulan/Observasi12BulanView";
import { getLaporanObservasi12BulanFromDB } from "@/report/services/laporan-observasi-12-bulan/observasi12BulanDb.service";

export const metadata = {
  title: "Laporan Observasi 12 Bulan | Regulator Dashboard",
  description: "Laporan Rekonsiliasi Penutupan Jendela Observasi 12 Bulan",
};

export default async function LaporanObservasi12BulanPage() {
  const data = await getLaporanObservasi12BulanFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <Observasi12BulanView initialData={data} />
    </main>
  );
}
