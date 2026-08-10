const sql = require('mssql');

async function checkTables() {
  const config = {
    user: 'sa',
    password: 'Mid2024!',
    server: 'localhost',
    database: 'BNI_MANDIRI_DB',
    options: {
      encrypt: false, // for local dev
      trustServerCertificate: true
    }
  };

  try {
    await sql.connect(config);
    const result = await sql.query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_TYPE = 'BASE TABLE'
    `);
    console.log(result.recordset.map(r => r.TABLE_NAME));
  } catch (err) {
    console.error('Error:', err);
  } finally {
    sql.close();
  }
}

checkTables();
