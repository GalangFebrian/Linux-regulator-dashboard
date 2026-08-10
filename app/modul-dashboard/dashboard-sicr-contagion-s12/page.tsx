import React from 'react';
import SicrContagionDashboardView from '@/modul-dashboard/components/dashboard-sicr-contagion-s12/SicrContagionDashboardView';
import { getSicrContagionData } from '@/modul-dashboard/services/dashboard-sicr-contagion-s12/sicrContagionDb.service';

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

  return <SicrContagionDashboardView initialData={initialData} />;
}
