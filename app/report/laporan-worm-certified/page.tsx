import React from "react";
import WormCertifiedView from "@/lib/laporan-worm-certified/components/WormCertifiedView";
import { getLaporanWormCertifiedFromDB } from "@/lib/laporan-worm-certified/services/wormCertifiedDb.service";

export const dynamic = "force-dynamic";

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
