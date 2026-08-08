import React from "react";
import KepatuhanSyariahView from "@/report/components/laporan-kepatuhan-syariah/KepatuhanSyariahView";
import { getLaporanKepatuhanSyariahFromDB } from "@/report/services/laporan-kepatuhan-syariah/kepatuhanSyariahDb.service";

export const metadata = {
  title: "Laporan Kepatuhan Syariah | Regulator Dashboard",
  description: "Laporan Identifikasi Halal & Kepatuhan Syariah (Sharia Compliance)",
};

export default async function LaporanKepatuhanSyariahPage() {
  const data = await getLaporanKepatuhanSyariahFromDB();

  return (
    <main className="min-h-screen">
      <KepatuhanSyariahView initialData={data} />
    </main>
  );
}
