import React from "react";
import { getRincianRecoveryLgdFromDB, getThemeFromDB } from "@/lib/laporan-rincian-komponen-recovery-LGD/services/rincianRecoveryLgdDb.service";
import RincianKomponenRecoveryLgdView from "@/lib/laporan-rincian-komponen-recovery-LGD/components/RincianKomponenRecoveryLgdView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Rincian Komponen Recovery LGD | Regulator Dashboard",
  description: "Laporan Rincian Komponen Recovery LGD (Riil Muamalah)",
};

export default async function RincianKomponenRecoveryLgdPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  
  const akad = typeof resolvedParams.akad === 'string' ? resolvedParams.akad : undefined;
  const search = typeof resolvedParams.search === 'string' ? resolvedParams.search : undefined;

  const data = await getRincianRecoveryLgdFromDB(akad, search);
  const initialTheme = await getThemeFromDB();

  return (
    <main className="min-h-screen bg-gray-100">
      <RincianKomponenRecoveryLgdView initialData={data} initialTheme={initialTheme} />
    </main>
  );
}
