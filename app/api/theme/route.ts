import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const pool = await getPool();
    const query = `
      SELECT id
            ,theme_name
            ,is_active
            ,color_bg_header
            ,color_text_primary
            ,color_text_muted
            ,color_bg_box
            ,color_border
            ,color_accent
            ,updated_at
            ,color_btn_dwnld
            ,color_btn_fltr_reprt
        FROM Ref_Dashboard_Theme where is_active='1'
    `;
    const result = await pool.request().query(query);
    if (result.recordset && result.recordset.length > 0) {
      return NextResponse.json(result.recordset[0]);
    }
    return NextResponse.json(null);
  } catch (error) {
    console.error("Failed to fetch theme", error);
    return NextResponse.json(null, { status: 500 });
  }
}
