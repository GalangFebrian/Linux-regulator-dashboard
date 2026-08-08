import React from "react";
import UjiHitungUlangView from "@/report/components/laporan-uji-hitung-ulang/UjiHitungUlangView";
import { getLaporanUjiHitungUlangFromDB } from "@/report/services/laporan-uji-hitung-ulang/ujiHitungUlangDb.service";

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
