import React from "react";
import FinalCkpnView from "@/report/components/laporan-final-ckpn/FinalCkpnView";
import { getLaporanFinalCkpnFromDB } from "@/report/services/laporan-final-ckpn/finalCkpnDb.service";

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

  return (
    <main className="min-h-screen bg-gray-100">
      <FinalCkpnView initialData={data} />
    </main>
  );
}
