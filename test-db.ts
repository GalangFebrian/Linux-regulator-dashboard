import { getPool } from "./lib/db";

async function run() {
  const pool = await getPool();
  const res = await pool.request().query("SELECT TOP 5 * FROM LGD_Calculation");
  console.log(res.recordset);
  process.exit(0);
}

run().catch(console.error);
