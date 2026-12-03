import { Pool, PoolConfig } from "pg";

const poolConfig: PoolConfig = {
  host: process.env.PG_HOST || process.env.DB_HOST || "192.168.12.95",
  port: parseInt(process.env.PG_PORT || process.env.DB_PORT || "5432", 10),
  user: process.env.PG_USER || process.env.DB_USER || "postgres",
  password: process.env.PG_PASSWORD || process.env.DB_PASSWORD || "admin123",
  database: process.env.PG_DATABASE || process.env.DB_NAME || "iPSAK413",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};

const poolMidConfig: PoolConfig = {
  host: process.env.PG_HOST || process.env.DB_HOST || "192.168.12.95",
  port: parseInt(process.env.PG_PORT || process.env.DB_PORT || "5432", 10),
  user: process.env.PG_USER || process.env.DB_USER || "postgres",
  password: process.env.PG_PASSWORD || process.env.DB_PASSWORD || "admin123",
  database: process.env.PG_DATABASE_MID || process.env.DB_MID_NAME || "iPSAK413_MID",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};

const poolStagingConfig: PoolConfig = {
  host: process.env.PG_HOST_STAGING || process.env.DB_HOST_STAGING || "192.168.12.95",
  port: parseInt(process.env.PG_PORT_STAGING || process.env.DB_PORT_STAGING || process.env.PG_PORT || process.env.DB_PORT || "5432", 10),
  user: process.env.PG_USER_STAGING || process.env.DB_USER_STAGING || "postgres",
  password: process.env.PG_PASSWORD_STAGING || process.env.DB_PASSWORD_STAGING || "admin123",
  database: process.env.PG_DATABASE_STAGING || process.env.DB_STAGING_NAME || "iPSAK413_Staging",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};

const poolDmmConfig: PoolConfig = {
  host: process.env.PG_HOST_DMM || process.env.DB_HOST_DMM || process.env.PG_HOST || process.env.DB_HOST || "192.168.12.95",
  port: parseInt(process.env.PG_PORT_DMM || process.env.DB_PORT_DMM || process.env.PG_PORT || process.env.DB_PORT || "5432", 10),
  user: process.env.PG_USER_DMM || process.env.DB_USER_DMM || process.env.PG_USER || process.env.DB_USER || "postgres",
  password: process.env.PG_PASSWORD_DMM || process.env.DB_PASSWORD_DMM || process.env.PG_PASSWORD || process.env.DB_PASSWORD || "admin123",
  database: process.env.PG_DATABASE_DMM || process.env.DB_DMM_NAME || "iPSAK413_DMM",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};


// Singleton pattern to prevent pool leak during Next.js development Hot Reload
declare global {
  var _pgPool: Pool | undefined;
  var _pgPoolMID: Pool | undefined;
  var _pgPoolStaging: Pool | undefined;
  var _pgPoolDMM: Pool | undefined;
}

let pool: Pool;
let poolMID: Pool;
let poolStaging: Pool;
let poolDMM: Pool;

if (process.env.NODE_ENV === "production") {
  pool = new Pool(poolConfig);
  poolMID = new Pool(poolMidConfig);
  poolStaging = new Pool(poolStagingConfig);
  poolDMM = new Pool(poolDmmConfig);
} else {
  if (!global._pgPool) {
    global._pgPool = new Pool(poolConfig);
  }
  if (!global._pgPoolMID) {
    global._pgPoolMID = new Pool(poolMidConfig);
  }
  if (!global._pgPoolStaging) {
    global._pgPoolStaging = new Pool(poolStagingConfig);
  }
  if (!global._pgPoolDMM) {
    global._pgPoolDMM = new Pool(poolDmmConfig);
  }
  pool = global._pgPool;
  poolMID = global._pgPoolMID;
  poolStaging = global._pgPoolStaging;
  poolDMM = global._pgPoolDMM;
}

/**
 * Mendapatkan koneksi pool PostgreSQL utama (database: iPSAK413)
 */
export async function getPool(): Promise<Pool> {
  return pool;
}

/**
 * Mendapatkan koneksi pool PostgreSQL MID (database: iPSAK413_MID)
 */
export async function getPoolMID(): Promise<Pool> {
  return poolMID;
}

/**
 * Mendapatkan koneksi pool PostgreSQL Staging (database: iPSAK413_Staging)
 */
export async function getPoolStaging(): Promise<Pool> {
  return poolStaging;
}

/**
 * Mendapatkan koneksi pool PostgreSQL DMM (database: iPSAK413_DMM)
 */
export async function getPoolDMM(): Promise<Pool> {
  return poolDMM;
}

/**
 * Helper untuk query langsung ke pool utama
 */
export async function query(text: string, params?: unknown[]) {
  return pool.query(text, params);
}

export { pool, poolMID, poolStaging, poolDMM };
export default pool;
