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

  // 1. Pemetaan Nama Segmen
  const segmentNames: { [key: string]: string } = {
    "1": "Komersil",
    "2": "Konsumer",
    "3": "Konsumer",
    "4": "Konsumer",
    "5": "Korporasi",
    "6": "Korporasi",
    "7": "Msme, retail",
    "8": "Konsumer, Kur, Msme",
  };

  // 2. Pemetaan Warna berdasarkan NOMOR Segmen (Sumber Tunggal)
  const segmentColorMap: { [key: string]: string } = {
    "1": "#60a5fa", // Biru
    "2": "#34d399", // Hijau
    "3": "#a3e635", // Hijau terang
    "4": "#a78bfa", // Ungu
    "5": "#fbbf24", // Kuning
    "6": "#06b6d4", // Cyan
    "7": "#f472b6", // Pink
    "8": "#ef4444", // Merah
  };

  // 3. Olah Data Kontribusi (Doughnut)
  const items = (rawContrib || []).map((row: any) => {
    const segName = row.Nama_Segment || segmentNames[row.Segment] || `Segment ${row.Segment}`;
    const fullName = `${row.Segment} ${segName}`;
    return {
      name: fullName,
      value: safe(row.Persentase),
      color: segmentColorMap[row.Segment] || "#94a3b8",
      amount: formatRupiah(safe(row.ECL_Final)),
    };
  });

  const totalEcl = rawContrib.length > 0 ? formatRupiah(rawContrib[0].Total) : "Rp 0";

  // 4. Olah Data Tren (Bar Chart) - Menggunakan Rank agar tidak ada gap
  const trendMap: { [key: string]: any } = {};
  
  (rawTrend || []).forEach((row: any) => {
    const month = new Date(row.Periode).toLocaleString('id-ID', { month: 'short' });
    const segName = row.Nama_Segment || segmentNames[row.Segment] || `Seg ${row.Segment}`;
    const fullName = `${row.Segment} ${segName}`;
    
    if (!trendMap[month]) {
      trendMap[month] = { month };
    }
    
    const idx = row.RN - 1; // Menggunakan Rank (0, 1, 2)
    if (idx >= 0 && idx < 3) {
      trendMap[month][`val${idx}`] = safe(row.Persentase);
      trendMap[month][`name${idx}`] = fullName;
      trendMap[month][`color${idx}`] = segmentColorMap[row.Segment] || "#94a3b8";
    }
  });

  const trendData = Object.values(trendMap);

  // 5. Olah Insights
  const insights = (rawTrend || [])
    .filter((row: any) => row.Alert_Message)
    .map((row: any) => row.Alert_Message);

  return {
    items,
    totalEcl,
    trendData,
    insights,
    colorMap: segmentColorMap, 
  };
}
