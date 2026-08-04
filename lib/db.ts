import sql from "mssql";

const config: sql.config = {
  user: "psak",
  password: "8TL@BMI2026!",
  server: "10.81.21.144",
  database: "iPSAK413",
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
