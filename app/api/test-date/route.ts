import { NextResponse } from 'next/server';
import { getPool } from '@/app/lib/db';

export async function GET() {
  try {
    const pool = await getPool();
    const res = await pool.request().query('SELECT TOP 5 tanggalLaporan FROM LGD_Calculation_Detail');
    return NextResponse.json(res.recordset);
  } catch (e: any) {
    return NextResponse.json({ error: e.toString() });
  }
}
