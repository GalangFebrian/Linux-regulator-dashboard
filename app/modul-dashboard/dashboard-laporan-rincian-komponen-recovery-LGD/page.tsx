import React from "react";
import RincianKomponenRecoveryLgdView from "@/lib/dashboard-laporan-rincian-komponen-recovery-LGD/components/rincianKomponenRecoveryLgdView";
import { getDashboardRincianRecoveryLGD } from "@/lib/dashboard-laporan-rincian-komponen-recovery-LGD/services/rincianRecoveryLgdDb.services";

export default async function DashboardLaporanRincianKomponenRecoveryLGDPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const tanggalFilter = typeof params.tanggalFilter === 'string' ? params.tanggalFilter : undefined;
  // Fetch data
  const dashboardData = await getDashboardRincianRecoveryLGD(tanggalFilter);

  return <RincianKomponenRecoveryLgdView data={dashboardData} />;
}
