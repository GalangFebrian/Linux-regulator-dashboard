import React from "react";
import UjiZeroRibaView from "@/lib/laporan-uji-zero-riba/components/UjiZeroRibaView";
import { getLaporanUjiZeroRibaFromDB } from "@/lib/laporan-uji-zero-riba/services/ujiZeroRibaDb.service";

export const metadata = {
  title: "Laporan Uji Verifikasi Zero-Riba | Regulator Dashboard",
  description: "Laporan Uji Verifikasi Basis Bebas Riba (Zero-Riba Baseline Verification)",
};

export default async function LaporanUjiZeroRibaPage() {
  const data = await getLaporanUjiZeroRibaFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <UjiZeroRibaView initialData={data} />
    </main>
  );
}
