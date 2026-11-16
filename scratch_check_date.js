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
      SELECT COUNT(*) as count FROM Report_Backtesting_CKPN_ZeroRiba_Baseline_Verification WHERE Tanggal_Laporan BETWEEN '2025-09-30' AND '2025-09-30'
    `);
    console.log('2025-09-30 count:', result.recordset);
    
    const result2 = await pool.request().query(`
      SELECT COUNT(*) as count FROM Report_Backtesting_CKPN_ZeroRiba_Baseline_Verification WHERE Tanggal_Laporan BETWEEN '2025-12-31' AND '2025-12-31'
    `);
    console.log('2025-12-31 count:', result2.recordset);
  } catch (err) {
    console.error(err);
  } finally {
    process.exit();
  }
})();
