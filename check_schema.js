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

async function checkSchema() {
  try {
    let pool = await sql.connect(config);
    let result = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Report_Detail_AuditTrail_COA'
    `);
    console.log(result.recordset);
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

checkSchema();
