import sql from "mssql";

const config: sql.config = {
  user: "sa",
  password: "saadmin1!",
  server: "192.168.12.120",
  database: "iPSAK71",
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

let pool: sql.ConnectionPool;

export async function getPool() {
  if (!pool) {
    pool = await sql.connect(config);
  }
  return pool;
}
