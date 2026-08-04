import { getDataTopBorrowers } from "../Query/analisis-konsen-risiko-dashboard/riskDashboard.service";


export async function getDashboardDataTopBorrowers() {
  const raw = await getDataTopBorrowers();

  console.log("RAW TOP BORROWERS:", raw); // debug

  const safe = (v: number | null | undefined) => v ?? 0;

  function formatRupiah(value: number) {
    if (value >= 1_000_000_000) {
      return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} M`;
    } else if (value >= 1_000_000) {
      return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} Juta`;
    } else {
      return `Rp ${value.toLocaleString("id-ID")}`;
    }
  }

  const itemsRaw = Array.isArray(raw) ? raw : [raw];

  const rows = itemsRaw.map((row: any) => ({
    name: row?.Nama_Debitur ?? "Unknown",
    sector: row?.Segment ?? "Unknown",
    headroom: "-",
    unwind: safe(row?.Remaining_Exposure),
    eclPrev: formatRupiah(safe(row?.ECL_Amount_Last)),
    eclCurrent: formatRupiah(safe(row?.ECL_Amount)),
    bucketPrev: row?.Bucket_Last ?? "-",
    bucketCurr: row?.Bucket_Curr ?? "-",
    stagePrev: safe(row?.Stage_Last),
    stageCurr: safe(row?.Stage_Curr),
    rodo: 0,
    lastReview: 0,
  }));

  const insights = Array.from(
    new Set(
      itemsRaw
        .filter((row: any) => row.Alert_Message)
        .map((row: any) => row.Alert_Message)
    )
  );

  return {
    meta: {
      bankName: "PT. Madani Intelsysdata",
      reportTitle: "Top 10 Borrowers",
      periodLabel: "Latest Month",
      dataCutoff: new Date().toISOString(),
      insights: insights
    },
    rows,
  };
}
