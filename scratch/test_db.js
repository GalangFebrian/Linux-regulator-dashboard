const sql = require('mssql');

const config = {
  user: "psak",
  password: "8TL@BMI2026!",
  server: "10.81.21.144",
  database: "iPSAK413",
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

async function run() {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT DISTINCT [Tanggal_Laporan]
      FROM [ReportAudit_Implementasi_LGD_Floor]
    `);
    console.log("Distinct Tanggal_Laporan:");
    console.log(result.recordset);
    sql.close();
  } catch (err) {
    console.error(err);
  }
}

run();
