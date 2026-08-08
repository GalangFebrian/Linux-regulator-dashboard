import React from "react";
import BiayaRestorasiUjrahView from "@/report/components/laporan-biaya-restorasi-ujrah/BiayaRestorasiUjrahView";
import { getLaporanBiayaRestorasiUjrahFromDB } from "@/report/services/laporan-biaya-restorasi-ujrah/biayaRestorasiUjrahDb.service";

export const metadata = {
  title: "Laporan Biaya Restorasi & Ujrah | Regulator Dashboard",
  description: "Laporan Kalkulasi Biaya Restorasi Fisik & Ujrah Perbaikan",
};

export default async function LaporanBiayaRestorasiUjrahPage() {
  const data = await getLaporanBiayaRestorasiUjrahFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <BiayaRestorasiUjrahView initialData={data} />
    </main>
  );
}
