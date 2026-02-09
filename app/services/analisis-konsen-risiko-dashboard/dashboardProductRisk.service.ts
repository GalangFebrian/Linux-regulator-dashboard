import { getDataProductContribution, getDataProductTrend } from "../Query/analisis-konsen-risiko-dashboard/riskDashboard.service";

export async function getDashboardDataProductRisk() {
  const [rawContrib, rawTrend] = await Promise.all([
    getDataProductContribution(),
    getDataProductTrend()
  ]);

  const safe = (v: number | null | undefined) => v ?? 0;

  function formatRupiah(value: number) {
    if (value >= 1_000_000_000) {
      return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
    } else if (value >= 1_000_000) {
      return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} Jt`;
    } else {
      return `Rp ${value.toLocaleString("id-ID")}`;
    }
  }

  // 1. Olah Data Kontribusi (Doughnut)
  const colors = ["#34d399", "#f87171", "#60a5fa", "#fbbf24", "#a78bfa", "#f472b6", "#2dd4bf", "#94a3b8"];
  const items = (rawContrib || []).map((row: any, index: number) => ({
    name: row.KETERANGAN || `Akad ${row.SANDI}`,
    value: Math.round(safe(row.Persentase) * 100),
    color: colors[index % colors.length],
    amount: formatRupiah(safe(row.ECL)),
  }));

  const totalEcl = rawContrib.length > 0 ? formatRupiah(rawContrib[0].Total_ECL) : "Rp 0";

  // 2. Olah Data Tren (Line Chart)
  const trendMap: { [key: string]: any } = {};
  
  (rawTrend || []).forEach((row: any) => {
    const month = new Date(row.Tanggal_Laporan).toLocaleString('id-ID', { month: 'short' });
    const productName = row.KETERANGAN || `Akad ${row.SANDI}`;
    
    if (!trendMap[month]) {
      trendMap[month] = { month };
    }
    
    // Impact di sini adalah nilai nominal ECL
    trendMap[month][productName] = safe(row.Impact);
  });

  const trendData = Object.values(trendMap);

  // 3. Olah Insights (Peringatan dari Database)
  const insights = (rawTrend || [])
    .filter((row: any) => row.Alert_Message)
    .map((row: any) => row.Alert_Message);

  return {
    items,
    totalEcl,
    trendData,
    insights
  };
}
