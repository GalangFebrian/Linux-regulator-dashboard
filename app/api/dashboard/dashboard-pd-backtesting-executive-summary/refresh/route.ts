import { NextResponse } from "next/server";
import { refreshExecutivePdSummarySnapshot } from "@/lib/dashboard-pd-backtesting-executive-summary/services/executivePdSummaryDb.service";
import { DfMode } from "@/lib/dashboard-pd-backtesting-executive-summary/types/executivePdSummary";

export async function POST(req: Request) {
  try {
    let body: { tanggalFilter?: unknown; dfMode?: unknown } = {};
    try {
      body = (await req.json()) as { tanggalFilter?: unknown; dfMode?: unknown };
    } catch {
      body = {};
    }

    const tanggalFilter =
      typeof body.tanggalFilter === "string" ? body.tanggalFilter.trim() : "";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalFilter)) {
      return NextResponse.json(
        {
          status: "error",
          message: "Parameter tanggalFilter (YYYY-MM-DD) wajib diisi.",
        },
        { status: 400 }
      );
    }

    const dfMode: DfMode =
      typeof body.dfMode === "string" &&
      body.dfMode.trim().toUpperCase() === "IN_SAMPLE"
        ? "IN_SAMPLE"
        : "OUT_OF_SAMPLE";

    const result = await refreshExecutivePdSummarySnapshot(
      tanggalFilter,
      dfMode
    );

    if (!result.refreshed) {
      return NextResponse.json(
        {
          status: "error",
          message: result.reason,
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: "success",
      tanggalFilter,
      dfMode,
    });
  } catch (error) {
    console.error("Failed to refresh Executive PD Summary snapshot:", error);
    return NextResponse.json(
      {
        status: "error",
        message: "Gagal menjalankan stored procedure refresh snapshot PD.",
      },
      { status: 500 }
    );
  }
}
