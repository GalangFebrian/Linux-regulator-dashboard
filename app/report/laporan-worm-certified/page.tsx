import React from "react";
import WormCertifiedView from "@/report/components/laporan-worm-certified/WormCertifiedView";
import { getLaporanWormCertifiedFromDB } from "@/report/services/laporan-worm-certified/wormCertifiedDb.service";

export const metadata = {
  title: "Laporan WORM Certified (Data Freeze) | Regulator Dashboard",
  description: "WORM Certified Report Generator (Data Freeze)",
};

export default async function LaporanWormCertifiedPage() {
  const data = await getLaporanWormCertifiedFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <WormCertifiedView initialData={data} />
    </main>
  );
}
