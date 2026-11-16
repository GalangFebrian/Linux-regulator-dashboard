import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export async function GET() {
  try {
    const pool = await getPool();
    const res = await pool.query(`
      select table_name 
      from information_schema.tables 
      where table_type = 'BASE TABLE'
    `);
    return NextResponse.json({ tables: res.rows.map(r => r.TABLE_NAME) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
