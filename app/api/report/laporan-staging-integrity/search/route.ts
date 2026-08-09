import { NextResponse } from "next/server";
import { searchRekeningStagingIntegrity } from "@/report/services/laporan-staging-integrity/stagingIntegrityDb.service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const noRekening = searchParams.get("noRekening");
  const periodeStart = searchParams.get("periodeStart") || "2025-12-31";
  const periodeEnd = searchParams.get("periodeEnd") || "2025-12-31";

  if (!noRekening) {
    return NextResponse.json(
      { error: "noRekening parameter is required" },
      { status: 400 }
    );
  }

  try {
    const data = await searchRekeningStagingIntegrity(noRekening, periodeStart, periodeEnd);
    if (!data) {
      return NextResponse.json(
        { error: "Data not found for the given noRekening" },
        { status: 404 }
      );
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error searching rekening:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
