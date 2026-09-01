import React from 'react';
import SicrContagionDashboardView from '@/lib/dashboard-sicr-contagion-s12/components/SicrContagionDashboardView';
import { getSicrContagionData, getThemeFromDB } from '@/lib/dashboard-sicr-contagion-s12/services/sicrContagionDb.service';

export const dynamic = "force-dynamic";

export const metadata = {
  title: 'SICR Contagion & Staging Report',
  description: 'Laporan Dampak Penularan Risiko SICR',
};

export default async function SicrContagionDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string; branch?: string }>
}) {
  const params = await searchParams;
  const periode = params.periode || '2025-12-31';
  const branch = params.branch || 'KONSOLIDASI NASIONAL';

  const initialData = await getSicrContagionData(periode, branch);
  const initialTheme = await getThemeFromDB();

  return <SicrContagionDashboardView initialData={initialData} initialTheme={initialTheme} />;
}
