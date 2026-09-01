import React from "react";
import Stage2KombinasiView from "@/lib/laporan-stage2-kombinasi/components/Stage2KombinasiView";
import { getLaporanStage2KombinasiFromDB, getThemeFromDB } from "@/lib/laporan-stage2-kombinasi/services/stage2KombinasiDb.service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Laporan Stage 2 Kombinasi | Regulator Dashboard",
  description: "Laporan Uji Integritas Alokasi Stage 2 Kombinasi (SICR & Default Impaired)",
};

export default async function LaporanStage2KombinasiPage({
  searchParams,
}: {
  searchParams: Promise<{ periodeStart?: string; periodeEnd?: string; cetakDate?: string; noRekening?: string }>;
}) {
  const resolvedParams = await searchParams;
  const data = await getLaporanStage2KombinasiFromDB(
    resolvedParams.periodeStart,
    resolvedParams.periodeEnd,
    resolvedParams.cetakDate,
    resolvedParams.noRekening
  );
  const initialTheme = await getThemeFromDB();


  return (
    <main className="min-h-screen bg-gray-100">
      <Stage2KombinasiView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
