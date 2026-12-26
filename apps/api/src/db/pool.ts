import mysql from 'mysql2/promise';
import { dbConfig, env } from '../config';

/** One shared connection pool for the whole API. Dates are stored in UTC, DECIMAL columns come back as numbers. */
export const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 8,
  charset: 'utf8mb4',
  timezone: 'Z',
  decimalNumbers: true,
  // MySQL 8 managed servers use caching_sha2_password: allow the driver to fetch the server's public key
  allowPublicKeyRetrieval: true,
  // some managed MySQL servers (and some hosts) require an encrypted connection: set DB_SSL=true
  ...(/^(1|true|yes)$/i.test(env.DB_SSL) ? { ssl: { rejectUnauthorized: false } } : {}),
});

export async function pingDb(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (e) {
    // show the real reason (wrong password, unknown database, blocked port ...) in the log
    console.error('   MySQL says:', (e as { code?: string; message?: string }).code || '', (e as Error).message);
    return false;
  }
}
