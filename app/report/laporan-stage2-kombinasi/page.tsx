import React from "react";
import Stage2KombinasiView from "@/report/components/laporan-stage2-kombinasi/Stage2KombinasiView";
import { getLaporanStage2KombinasiFromDB } from "@/report/services/laporan-stage2-kombinasi/stage2KombinasiDb.service";

export const metadata = {
  title: "Laporan Stage 2 Kombinasi | Regulator Dashboard",
  description: "Laporan Uji Integritas Alokasi Stage 2 Kombinasi (SICR & Default Impaired)",
};

export default async function LaporanStage2KombinasiPage() {
  const data = await getLaporanStage2KombinasiFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <Stage2KombinasiView initialData={data} />
    </main>
  );
}
