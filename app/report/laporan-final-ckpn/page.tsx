import React from "react";
import FinalCkpnView from "@/lib/laporan-final-ckpn/components/FinalCkpnView";
import { getLaporanFinalCkpnFromDB, getThemeFromDB } from "@/lib/laporan-final-ckpn/services/finalCkpnDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Final CKPN | Regulator Dashboard",
  description: "Laporan Perhitungan Final Cadangan Kerugian Penurunan Nilai (CKPN)",
};

export default async function LaporanFinalCkpnPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === 'string' ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === 'string' ? resolvedParams.periodeEnd : undefined;

  const data = await getLaporanFinalCkpnFromDB(periodeStart, periodeEnd);
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <FinalCkpnView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
