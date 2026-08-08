import React from "react";
import UjiMevSyariahView from "@/report/components/laporan-uji-mev-syariah/UjiMevSyariahView";
import { getLaporanUjiMevSyariahFromDB } from "@/report/services/laporan-uji-mev-syariah/ujiMevSyariahDb.service";

export const metadata = {
  title: "Laporan Uji MEV & Discounting Syariah | Regulator Dashboard",
  description: "Laporan Uji MEV & Discounting Syariah (Forward-Looking Test)",
};

export default async function LaporanUjiMevSyariahPage() {
  const data = await getLaporanUjiMevSyariahFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <UjiMevSyariahView initialData={data} />
    </main>
  );
}
