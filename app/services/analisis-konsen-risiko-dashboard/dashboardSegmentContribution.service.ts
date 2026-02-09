import { getDataSegmentContribution, getDataSegmentTrend } from "../Query/analisis-konsen-risiko-dashboard/riskDashboard.service";

export async function getDashboardDataSegmentContribution() {
  const [rawContrib, rawTrend] = await Promise.all([
    getDataSegmentContribution(),
    getDataSegmentTrend()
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

  const segmentNames: { [key: string]: string } = {
    "1": "Komersil",
    "2": "Konsumer",
    "4": "Konsumer",
    "5": "Konsumer, Kur, Msme",
    "6": "Korporasi",
    "7": "Korporasi",
    "8": "Msme, retail"
  };

  // 1. Olah Data Kontribusi (Doughnut)
  const colors = ["#f87171", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa", "#f472b6", "#2dd4bf", "#94a3b8"];
  const items = (rawContrib || []).map((row: any, index: number) => ({
    name: row.Nama_Segment || segmentNames[row.Segment] || `Segment ${row.Segment}`,
    value: Math.round(safe(row.Persentase) * 100),
    color: colors[index % colors.length],
    amount: formatRupiah(safe(row.ECL_Final)),
  }));

  const totalEcl = rawContrib.length > 0 ? formatRupiah(rawContrib[0].Total) : "Rp 0";

  // 2. Olah Data Tren (Bar Chart)
  // Menggunakan kolom 'Persentase' dari SQL agar garis tren (total) akurat
  const trendMap: { [key: string]: any } = {};
  
  (rawTrend || []).forEach((row: any) => {
    const month = new Date(row.Periode).toLocaleString('id-ID', { month: 'short' });
    const segName = segmentNames[row.Segment] || `Seg ${row.Segment}`;
    
    if (!trendMap[month]) {
      trendMap[month] = { month, total: 0 };
    }
    
    const val = safe(row.Persentase);
    if (!trendMap[month][segName]) {
      trendMap[month][segName] = 0;
    }
    trendMap[month][segName] += val;
    trendMap[month].total += val; // Garis tren adalah akumulasi dari bar yang tampil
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