import React from "react";
import UjiHitungUlangView from "@/lib/laporan-uji-hitung-ulang/components/UjiHitungUlangView";
import { getLaporanUjiHitungUlangFromDB } from "@/lib/laporan-uji-hitung-ulang/services/ujiHitungUlangDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Uji Hitung Ulang | Regulator Dashboard",
  description: "Laporan Uji Hitung Ulang & Rekalkulasi (Re-Computation Test)",
};

export default async function LaporanUjiHitungUlangPage() {
  const data = await getLaporanUjiHitungUlangFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <UjiHitungUlangView initialData={data} />
    </main>
  );
}
