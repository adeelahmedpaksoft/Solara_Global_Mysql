import 'dotenv/config';
import path from 'node:path';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(4000),
  WEB_URL: z.string().default('http://localhost:3000'),
  // MySQL: GoDaddy fills DB_HOST / DB_USER / DB_PASSWORD / DB_NAME for you (see db/pool.ts for every name that is understood)
  DB_SSL: z.string().default(''),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev-access-secret-change-me-before-production'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev-refresh-secret-change-me-before-production'),
  ADMIN_EMAIL: z.string().default('admin@example.com'),
  ADMIN_PASSWORD: z.string().default('ChangeMe!12345'),
  // The minimum investment is fixed at 307 USD. (Any MIN_INVESTMENT value set on the host is ignored, see below.)
  CURRENCY: z.string().default('usd'),
  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default('Solara Global <customerservice@solaraglobal.us>'),
  ADMIN_NOTIFY_EMAIL: z.string().default('info@solaraglobal.us'),
  // Every investor / admin sign-in is e-mailed here (the "login confirmation" the client asked for)
  LOGIN_NOTIFY_EMAIL: z.string().default('info@solaraglobal.us'),
  // Optional: send mail through Resend's HTTPS API instead of SMTP (some hosts, e.g. Render free, block SMTP ports)
  RESEND_API_KEY: z.string().default(''),
  // Customer-service inbox: the investor portal "Contact us" pop-up is sent here
  SUPPORT_EMAIL: z.string().default('customerservice@solaraglobal.us'),
  // Payment details shown to investors after they submit (override on Render if they ever change)
  PAYMENT_RECIPIENT_NAME: z.string().default('Solara Global'),
  UPLOAD_DIR: z.string().default('uploads'),
});

export const env = { ...schema.parse(process.env), MIN_INVESTMENT: 307 };

/**
 * MySQL connection settings. GoDaddy Managed MySQL puts the details into secrets named DB_*; a few other common
 * names are accepted too, and so is one single DATABASE_URL (mysql://user:password@host:3306/database) for other hosts.
 */
function readDbConfig() {
  const e = process.env;
  const url = e.DATABASE_URL || e.MYSQL_URL;
  if (url) {
    const u = new URL(url);
    return { host: u.hostname, port: Number(u.port || 3306), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), database: u.pathname.replace(/^\//, '') };
  }
  return {
    host: e.DB_HOST || e.DB_SERVER || e.MYSQL_HOST || '127.0.0.1',
    port: Number(e.DB_PORT || e.MYSQL_PORT || 3306),
    user: e.DB_USER || e.DB_USERNAME || e.MYSQL_USER || 'root',
    password: e.DB_PASSWORD || e.DB_PASS || e.MYSQL_PASSWORD || '',
    database: e.DB_NAME || e.DB_DATABASE || e.MYSQL_DATABASE || 'solara_global',
  };
}
export const dbConfig = readDbConfig();
export const isProd = env.NODE_ENV === 'production';
export const UPLOAD_ROOT = path.resolve(process.cwd(), env.UPLOAD_DIR);

if (isProd && (env.JWT_ACCESS_SECRET.startsWith('dev-') || env.JWT_REFRESH_SECRET.startsWith('dev-'))) {
  throw new Error('Set strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET before running in production.');
}
