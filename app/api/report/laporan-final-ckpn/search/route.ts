import { NextResponse } from "next/server";
import { searchRekeningFinalCkpn } from "@/report/services/laporan-final-ckpn/finalCkpnDb.service";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const noRekening = searchParams.get("noRekening");

  if (!noRekening) {
    return NextResponse.json(
      { error: "noRekening parameter is required" },
      { status: 400 }
    );
  }

  try {
    const data = await searchRekeningFinalCkpn(noRekening);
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
