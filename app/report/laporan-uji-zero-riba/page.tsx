import React from "react";
import UjiZeroRibaView from "@/lib/laporan-uji-zero-riba/components/UjiZeroRibaView";
import { getLaporanUjiZeroRibaFromDB, getThemeFromDB } from "@/lib/laporan-uji-zero-riba/services/ujiZeroRibaDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Uji Verifikasi Zero-Riba | Regulator Dashboard",
  description: "Laporan Uji Verifikasi Basis Bebas Riba (Zero-Riba Baseline Verification)",
};

export default async function LaporanUjiZeroRibaPage({
  searchParams,
}: {
  searchParams: Promise<{ periodeStart?: string; periodeEnd?: string; cetakDate?: string; noRekening?: string }>;
}) {
  const resolvedParams = await searchParams;
  const data = await getLaporanUjiZeroRibaFromDB(
    resolvedParams.periodeStart,
    resolvedParams.periodeEnd,
    resolvedParams.cetakDate,
    resolvedParams.noRekening
  );
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <UjiZeroRibaView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
