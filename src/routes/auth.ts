import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config';
import { audit } from '../lib/audit';
import { ensureInvestorFields } from '../lib/ids';
import { HttpError } from '../lib/errors';
import { button, emailLayout, notifyLogin, sendMail } from '../lib/mailer';
import { clearSession, createOneTimeToken, hashToken, issueSession, verifyRefresh } from '../lib/tokens';
import { requireAuth } from '../middleware/auth';
import { User } from '../models';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false });

const publicUser = (u: InstanceType<typeof User>) => ({
  id: u.id as string,
  name: u.name,
  email: u.email,
  role: u.role as 'investor' | 'admin',
  phone: u.phone ?? null,
  country: u.country ?? null,
  address: u.address ?? null,
  investorId: u.investorId ?? null,
  repayment: u.repayment?.method ? { method: u.repayment.method as string, details: u.repayment.details ?? '' } : null,
});

/** Investors: 3 wrong passwords lock the account for 20 minutes, then an email reset is required. */
const MAX_ATTEMPTS = 3;
const LOCK_MINUTES = 20;
/** Admins keep a gentler rule so the only admin cannot be locked out of the panel by a stranger. */
const ADMIN_MAX_ATTEMPTS = 5;
const ADMIN_LOCK_MINUTES = 15;

export const passwordRule = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .regex(/[A-Z]/, 'Password needs an upper-case letter')
  .regex(/[a-z]/, 'Password needs a lower-case letter')
  .regex(/[0-9]/, 'Password needs a number');

router.post('/login', limiter, async (req, res) => {
  const { email, password } = z.object({ email: z.email(), password: z.string().min(1) }).parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase() });
  const actor = { id: user?.id, email };
  const fail = async () => {
    await audit(req, 'login_failed', {}, actor);
    return res.status(401).json({ error: 'Invalid email or password' });
  };
  if (!user || !user.passwordHash) return fail();
  const isAdmin = user.role === 'admin';
  const now = new Date();
  if (user.lockUntil && user.lockUntil > now) {
    const minutes = Math.max(1, Math.ceil((user.lockUntil.getTime() - now.getTime()) / 60000));
    return res.status(423).json({
      code: 'LOCKED',
      retryAfterMinutes: minutes,
      error: `Too many failed attempts. For your security this account is locked. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
  if (user.resetRequired && !isAdmin) {
    // the 20 minutes are over: the investor must prove ownership of the email and choose a new password
    await audit(req, 'login_blocked_reset_required', {}, actor);
    return res.status(403).json({ code: 'RESET_REQUIRED', error: 'Your account was locked earlier after 3 incorrect password attempts. To unlock it, enter the email connected to your account and we will send you a link to set up a new password.' });
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    // failed attempts only count together when they happen within one lock period (old mistakes are forgotten)
    const windowMs = (isAdmin ? ADMIN_LOCK_MINUTES : LOCK_MINUTES) * 60 * 1000;
    if (!user.lastFailedAt || now.getTime() - user.lastFailedAt.getTime() > windowMs) user.failedLogins = 0;
    user.lastFailedAt = now;
    user.failedLogins += 1;
    const limit = isAdmin ? ADMIN_MAX_ATTEMPTS : MAX_ATTEMPTS;
    const lockMinutes = isAdmin ? ADMIN_LOCK_MINUTES : LOCK_MINUTES;
    if (user.failedLogins >= limit) {
      user.failedLogins = 0;
      user.lockUntil = new Date(now.getTime() + lockMinutes * 60 * 1000);
      if (!isAdmin) user.resetRequired = true;
      await user.save();
      await audit(req, 'account_locked', { minutes: lockMinutes }, actor);
      return res.status(423).json({
        code: 'LOCKED',
        retryAfterMinutes: lockMinutes,
        error: `Too many failed attempts. For your security this account is locked for ${lockMinutes} minutes.${isAdmin ? '' : ' After that you will be asked to confirm your email and set a new password.'}`,
      });
    }
    await user.save();
    return fail();
  }
  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  await ensureInvestorFields(user);
  const tokens = issueSession(res, user.id, user.role as 'investor' | 'admin');
  await audit(req, 'login_success', {}, actor);
  notifyLogin(user, req.ip, req.headers['user-agent']);
  res.json({ user: publicUser(user), ...tokens });
});

router.post('/refresh', async (req, res) => {
  const token: string | undefined = req.cookies?.refresh_token ?? req.body?.refreshToken;
  if (!token) return res.status(401).json({ error: 'No refresh token' });
  try {
    const payload = verifyRefresh(token);
    const user = await User.findById(payload.sub);
    if (!user || user.status !== 'active') throw new Error('inactive');
    const tokens = issueSession(res, user.id, user.role as 'investor' | 'admin');
    res.json({ user: publicUser(user), ...tokens });
  } catch {
    clearSession(res);
    res.status(401).json({ error: 'Session expired' });
  }
});

router.post('/logout', async (req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.auth!.id);
  if (!user || user.status !== 'active') throw new HttpError(401, 'Not authenticated');
  await ensureInvestorFields(user);
  res.json({ user: publicUser(user) });
});

/** "My account": investors (and admins) update their own contact details. */
router.patch('/profile', requireAuth, async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      phone: z.string().trim().min(5, 'Enter a valid phone number').max(40).optional(),
      country: z.string().trim().min(2).max(80).optional(),
      address: z.string().trim().min(5, 'Enter your full address').max(300).optional(),
    })
    .parse(req.body);
  const user = await User.findById(req.auth!.id);
  if (!user || user.status !== 'active') throw new HttpError(401, 'Not authenticated');
  Object.assign(user, body);
  await user.save();
  await audit(req, 'profile_updated', { fields: Object.keys(body) });
  res.json({ user: publicUser(user) });
});

/** Signed-in users change their own password (the current password is required). */
/** Investor chooses how they want to be paid back: bank wire, crypto or Zelle, plus the details to pay to. */
router.patch('/repayment', requireAuth, async (req, res) => {
  const body = z
    .object({
      method: z.enum(['bank_wire', 'crypto', 'zelle']),
      details: z.string().trim().min(3, 'Enter the details we should pay to (account, wallet address or Zelle email/phone)').max(1000),
    })
    .parse(req.body);
  const user = await User.findById(req.auth!.id);
  if (!user) return res.status(401).json({ error: 'Not signed in' });
  user.repayment = { method: body.method, details: body.details, updatedAt: new Date() };
  await user.save();
  await audit(req, 'repayment_method_updated', { method: body.method }, { email: user.email });
  res.json({ user: publicUser(user) });
});

router.post('/change-password', requireAuth, limiter, async (req, res) => {
  const body = z.object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: passwordRule }).parse(req.body);
  const user = await User.findById(req.auth!.id);
  if (!user || !user.passwordHash || user.status !== 'active') throw new HttpError(401, 'Not authenticated');
  if (!(await bcrypt.compare(body.currentPassword, user.passwordHash))) throw new HttpError(400, 'Your current password is not correct');
  if (body.currentPassword === body.newPassword) throw new HttpError(400, 'Choose a password that is different from the current one');
  user.passwordHash = await bcrypt.hash(body.newPassword, 12);
  await user.save();
  await audit(req, 'password_changed', {}, { id: user.id, email: user.email });
  res.json({ ok: true });
});

/** Used for the first-time "create your password" link and for password resets. */
router.post('/set-password', limiter, async (req, res) => {
  const body = z.object({ email: z.email(), token: z.string().min(20), password: passwordRule }).parse(req.body);
  const user = await User.findOne({
    email: body.email.toLowerCase(),
    setupTokenHash: hashToken(body.token),
    setupTokenExpires: { $gt: new Date() },
  });
  if (!user) throw new HttpError(400, 'This link is invalid or has expired. Please request a new one.');
  user.passwordHash = await bcrypt.hash(body.password, 12);
  user.setupTokenHash = undefined;
  user.setupTokenExpires = undefined;
  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.resetRequired = false;
  user.lastLoginAt = new Date();
  await user.save();
  await ensureInvestorFields(user);
  await audit(req, 'password_set', {}, { id: user.id, email: user.email });
  const tokens = issueSession(res, user.id, user.role as 'investor' | 'admin');
  notifyLogin(user, req.ip, req.headers['user-agent'], true);
  res.json({ user: publicUser(user), ...tokens });
});

router.post('/forgot-password', limiter, async (req, res) => {
  const { email } = z.object({ email: z.email() }).parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase(), status: 'active' });
  if (user) {
    const t = createOneTimeToken();
    user.setupTokenHash = t.hash;
    user.setupTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();
    const link = `${env.WEB_URL}/set-password?email=${encodeURIComponent(user.email)}&token=${t.token}`;
    await sendMail({
      to: user.email,
      subject: 'Reset your Solara Global password',
      html: emailLayout('Reset your password', `<p>Use the button below to choose a new password. The link is valid for 1 hour.</p>${button(link, 'Choose a new password')}`),
      text: `Reset your password: ${link}`,
    });
    await audit(req, 'password_reset_requested', {}, { id: user.id, email: user.email });
  }
  // Always the same answer so nobody can discover which emails are registered.
  res.json({ ok: true });
});

export default router;
