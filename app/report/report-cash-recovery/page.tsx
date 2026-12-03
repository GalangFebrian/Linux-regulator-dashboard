import React from "react";
import { getReportCashRecoveryFromDB, getThemeFromDB } from "@/lib/report-cash-recovery/services/cashRecoveryDb.service";
import ReportCashRecoveryView from "@/lib/report-cash-recovery/components/ReportCashRecoveryView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Report Cash Recovery | Regulator Dashboard",
  description: "Laporan Rincian Cash Recovery",
};

export default async function ReportCashRecoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const periode = typeof resolvedParams.periode === "string" ? resolvedParams.periode : undefined;
  const tanggalLaporan = typeof resolvedParams.tanggalLaporan === "string" ? resolvedParams.tanggalLaporan : undefined;
  const jenisAkad = typeof resolvedParams.jenisAkad === "string" ? resolvedParams.jenisAkad : undefined;
  const search = typeof resolvedParams.search === "string" ? resolvedParams.search : undefined;

  const data = await getReportCashRecoveryFromDB(tanggalLaporan, jenisAkad, search, periode);
  const initialTheme = await getThemeFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <ReportCashRecoveryView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
