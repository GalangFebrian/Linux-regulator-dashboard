import { NextResponse } from "next/server";
import { searchRekeningFinalCkpn } from "@/lib/laporan-final-ckpn/services/finalCkpnDb.service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const noRekening = searchParams.get("noRekening");
  const periodeStart = searchParams.get("periodeStart") || undefined;
  const periodeEnd = searchParams.get("periodeEnd") || undefined;

  if (!noRekening) {
    return NextResponse.json(
      { error: "noRekening parameter is required" },
      { status: 400 }
    );
  }

  try {
    const data = await searchRekeningFinalCkpn(noRekening, periodeStart, periodeEnd);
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
