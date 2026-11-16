const sql = require('mssql');
const config = {
  user: 'sa',
  password: 'saadmin1!',
  server: '192.168.100.101',
  database: 'iPSAK71',
  options: { encrypt: false, trustServerCertificate: true }
};
(async () => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT TOP 1 * FROM Report_Backtesting_CKPN_ZeroRiba_Baseline_Verification
    `);
    console.log(result.recordset);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
})();
