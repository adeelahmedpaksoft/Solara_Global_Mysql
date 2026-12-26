import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { dbConfig, env, isProd } from './config';
import { pingDb } from './db/pool';
import { ensureBootstrapAdmin } from './lib/bootstrap';
import { migrate } from './models';
import { errorHandler, notFound } from './middleware/error';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import checkoutRoutes from './routes/checkout';
import contactRoutes from './routes/contact';
import filesRoutes from './routes/files';
import portalRoutes from './routes/portal';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.WEB_URL, credentials: true }));

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));

// Hosting health checks usually probe the site root, so answer there too (no database call, always fast).
app.get('/', (_req, res) => res.json({ ok: true, service: 'solara-api' }));
app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/api/health', async (_req, res) => res.json({ ok: true, db: await pingDb() }));
app.use('/api/auth', authRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

async function main() {
  if (!(await pingDb())) throw new Error(`Cannot connect to MySQL at ${dbConfig.host}:${dbConfig.port} (database "${dbConfig.database}", user "${dbConfig.user}")`);
  await migrate(); // creates the tables the first time
  await ensureBootstrapAdmin().catch((e) => console.error('Admin bootstrap failed:', e.message));
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`\n✅ Solara API running on http://localhost:${env.PORT}  (${isProd ? 'production' : 'development'})`);
    console.log('   MySQL connected\n');
  });
}

main().catch((err) => {
  console.error('\n❌ Could not start the API:', err.message);
  if (/Cannot connect to MySQL|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|Access denied|Unknown database/i.test(String(err.message))) {
    console.error('   Check the database settings: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME (on GoDaddy these are filled in for you under Secrets).\n');
  }
  process.exit(1);
});
