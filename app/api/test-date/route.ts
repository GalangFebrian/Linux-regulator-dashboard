import { NextResponse } from 'next/server';
import { getPool } from '@/app/lib/db';

export async function GET() {
  try {
    const pool = await getPool();
    const res = await pool.query("select top 5 tanggallaporan from lgd_calculation_detail");
    return NextResponse.json(res.rows);
  } catch (e: any) {
    return NextResponse.json({ error: e.toString() });
  }
}
