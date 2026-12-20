import bcrypt from 'bcryptjs';
import { env, isProd } from '../config';
import { User } from '../models';

/**
 * Makes sure the admin account named in ADMIN_EMAIL / ADMIN_PASSWORD exists (created only when missing, so a password
 * changed later inside the app is never overwritten). To get your own first admin login: set those two variables on
 * Render, redeploy, then sign in and add everyone else under Admin → Admin team.
 */
export async function ensureBootstrapAdmin() {
  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  if (!email || email === 'admin@example.com') return; // placeholder from .env.example: nothing to create in production
  if (isProd && env.ADMIN_PASSWORD === 'ChangeMe!12345') {
    console.warn('⚠️  ADMIN_PASSWORD is still the default: not creating the admin account. Set a strong ADMIN_PASSWORD on the host.');
    return;
  }
  if (await User.exists({ email })) return;
  await User.create({ name: 'Administrator', email, role: 'admin', passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12) });
  console.log(`✔ Admin account created for ${email}`);
}
