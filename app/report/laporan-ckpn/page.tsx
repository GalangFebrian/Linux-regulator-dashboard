import React from "react";
import { getLaporanCkpnFromDB, getThemeFromDB } from "@/lib/laporan-ckpn/services/ckpnDb.service";
import LaporanCkpnView from "@/lib/laporan-ckpn/components/LaporanCkpnView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Report CKPN | Regulator Dashboard",
  description: "Laporan Perhitungan CKPN",
};

export default async function LaporanCkpnPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periodeStart = typeof resolvedParams.periodeStart === 'string' ? resolvedParams.periodeStart : undefined;
  const periodeEnd = typeof resolvedParams.periodeEnd === 'string' ? resolvedParams.periodeEnd : undefined;
  
  const periodeLaporan = typeof resolvedParams.periodeLaporan === 'string' ? resolvedParams.periodeLaporan : undefined;
  const segment = typeof resolvedParams.segment === 'string' ? resolvedParams.segment : undefined;
  const bucket = typeof resolvedParams.bucket === 'string' ? resolvedParams.bucket : undefined;
  const metodeCkpn = typeof resolvedParams.metodeCkpn === 'string' ? resolvedParams.metodeCkpn : undefined;
  const jenisAkad = typeof resolvedParams.jenisAkad === 'string' ? resolvedParams.jenisAkad : undefined;
  const search = typeof resolvedParams.search === 'string' ? resolvedParams.search : undefined;

  const data = await getLaporanCkpnFromDB(
    periodeStart, 
    periodeEnd,
    periodeLaporan,
    segment,
    bucket,
    metodeCkpn,
    jenisAkad,
    search
  );

  const initialTheme = await getThemeFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <LaporanCkpnView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
