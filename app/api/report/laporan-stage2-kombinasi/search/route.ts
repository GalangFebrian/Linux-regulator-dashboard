import { NextRequest, NextResponse } from "next/server";
import { getLaporanStage2KombinasiFromDB } from "@/lib/laporan-stage2-kombinasi/services/stage2KombinasiDb.service";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const noRekening = searchParams.get("noRekening") || "";
  const periodeStart = searchParams.get("periodeStart") || "";
  const periodeEnd = searchParams.get("periodeEnd") || "";
  const cetakDate = searchParams.get("cetakDate") || "";

  if (!noRekening) {
    return NextResponse.json({ error: "noRekening required" }, { status: 400 });
  }

  const data = await getLaporanStage2KombinasiFromDB(periodeStart, periodeEnd, cetakDate, noRekening);
  
  if (data.sampelAudit.sampel1.noRekening === "-" && data.sampelAudit.sampel2.noRekening === "-") {
    return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json(data.sampelAudit);
}
