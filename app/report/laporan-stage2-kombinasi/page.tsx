import React from "react";
import Stage2KombinasiView from "@/lib/laporan-stage2-kombinasi/components/Stage2KombinasiView";
import { getLaporanStage2KombinasiFromDB } from "@/lib/laporan-stage2-kombinasi/services/stage2KombinasiDb.service";

export const metadata = {
  title: "Laporan Stage 2 Kombinasi | Regulator Dashboard",
  description: "Laporan Uji Integritas Alokasi Stage 2 Kombinasi (SICR & Default Impaired)",
};

export default async function LaporanStage2KombinasiPage({
  searchParams,
}: {
  searchParams: { periodeStart?: string; periodeEnd?: string; cetakDate?: string; noRekening?: string };
}) {
  const data = await getLaporanStage2KombinasiFromDB(
    searchParams.periodeStart,
    searchParams.periodeEnd,
    searchParams.cetakDate,
    searchParams.noRekening
  );

  return (
    <main className="min-h-screen bg-gray-100">
      <Stage2KombinasiView initialData={data} />
    </main>
  );
}
