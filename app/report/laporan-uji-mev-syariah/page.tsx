import React from "react";
import UjiMevSyariahView from "@/lib/laporan-uji-mev-syariah/components/UjiMevSyariahView";
import { getLaporanUjiMevSyariahFromDB } from "@/lib/laporan-uji-mev-syariah/services/ujiMevSyariahDb.service";

export const dynamic = "force-dynamic";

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
