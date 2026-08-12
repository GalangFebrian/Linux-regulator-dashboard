import { NextRequest, NextResponse } from "next/server";
import { getLaporanUjiZeroRibaFromDB } from "@/lib/laporan-uji-zero-riba/services/ujiZeroRibaDb.service";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const noRekening = searchParams.get("noRekening") || "";
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";
  const cetakDate = searchParams.get("cetakDate") || "";

  if (!noRekening) {
    return NextResponse.json({ error: "noRekening required" }, { status: 400 });
  }

  const data = await getLaporanUjiZeroRibaFromDB(periodeStart, periodeEnd, cetakDate, noRekening);
  
  return NextResponse.json(data.sampelAudit);
}
