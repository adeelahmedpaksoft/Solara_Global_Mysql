import crypto from 'node:crypto';
import { Router } from 'express';
import { isValidId } from '../db/orm';
import { z } from 'zod';
import { env } from '../config';
import { audit } from '../lib/audit';
import { toCsv } from '../lib/csv';
import { HttpError } from '../lib/errors';
import { confirmPayment, money } from '../lib/fulfill';
import { ensureInvestorFields } from '../lib/ids';
import { button, emailLayout, escHtml, sendMail, welcomeLetterHtml } from '../lib/mailer';
import { instructionsEmailHtml } from '../lib/paymentInstructions';
import { REFERRAL_BONUS, creditsByInvestment } from '../lib/referral';
import { PAYMENT_METHODS, PLANS, addMonths, paymentLabel, planById, totalReturn } from '../lib/plans';
import { investmentView } from './portal';
import { requireAdmin } from '../middleware/auth';
import { uploader } from '../middleware/upload';
import { deleteStored, readForDbCopy } from '../lib/storage';
import { createOneTimeToken } from '../lib/tokens';
import { AuditLog, Investment, InvestorDocument, Message, Report, Update, User } from '../models';

const router = Router();
router.use(requireAdmin);

const created = (x: unknown) => (x as { createdAt: Date }).createdAt;
const oid = (v: unknown) => {
  const s = String(v);
  if (!isValidId(s)) throw new HttpError(404, 'Not found');
  return s;
};

/* ---------------- Overview ---------------- */
router.get('/stats', async (_req, res) => {
  const [investors, paid, pending, recent, messages] = await Promise.all([
    User.countDocuments({ role: 'investor' }),
    Investment.groupStats({ where: { status: 'paid' }, sum: 'amount' }),
    Investment.countDocuments({ status: 'pending' }),
    Investment.find().sort({ createdAt: -1 }).limit(6),
    Message.find().sort({ createdAt: -1 }).limit(5),
  ]);
  res.json({
    investors,
    totalRaised: paid[0]?.total ?? 0,
    paidCount: paid[0]?.count ?? 0,
    pendingCount: pending,
    recent: recent.map((i) => ({ id: i.id, reference: i.reference, name: i.investor?.fullName, amount: i.amount, status: i.status, createdAt: created(i) })),
    messages: messages.map((m) => ({ id: m.id, name: m.name, email: m.email, subject: m.subject, message: m.message, createdAt: created(m) })),
  });
});

/* ---------------- Manage investors ---------------- */
router.get('/investors', async (req, res) => {
  const q = z.object({ q: z.string().optional() }).parse(req.query).q?.trim();
  const users = await User.find({ role: 'investor', ...(q ? { $or: [{ name: { $contains: q } }, { email: { $contains: q } }, { investorId: { $contains: q } }] } : {}) })
    .sort({ createdAt: -1 })
    .limit(500);
  const totals = await Investment.groupStats({ where: { status: 'paid', user: { $in: users.map((u) => u._id) } }, by: 'user', sum: 'amount' });
  const pendingRows = await Investment.groupStats({ where: { status: 'pending', user: { $in: users.map((u) => u._id) } }, by: 'user', sum: 'amount' });
  const pendingBy = new Map(pendingRows.map((t) => [String(t._id), t.count as number]));
  const byUser = new Map(totals.map((t) => [String(t._id), t]));
  res.json({
    items: users.map((u) => ({
      id: u.id,
      investorId: u.investorId ?? null,
      name: u.name,
      email: u.email,
      phone: u.phone ?? null,
      country: u.country ?? null,
      status: u.status,
      hasPassword: Boolean(u.passwordHash),
      lastLoginAt: u.lastLoginAt ?? null,
      createdAt: created(u),
      totalInvested: byUser.get(u.id)?.total ?? 0,
      investmentCount: byUser.get(u.id)?.count ?? 0,
      funded: (byUser.get(u.id)?.count ?? 0) > 0, // has at least one confirmed (paid) investment
      pendingCount: pendingBy.get(u.id) ?? 0,
      repaymentMethod: u.repayment?.method ? paymentLabel(u.repayment.method as string) : null,
    })),
  });
});

/** One investor with every investment: amount, percentage, months, total return, payout date, starting date. */
router.get('/investors/:id', async (req, res) => {
  const user = await User.findOne({ _id: oid(req.params.id), role: 'investor' });
  if (!user) throw new HttpError(404, 'Investor not found');
  await ensureInvestorFields(user);
  const list = await Investment.find({ user: user._id }).sort({ createdAt: -1 });
  const paid = list.filter((i) => i.status === 'paid');
  // referral bonuses credited to this investor's account (added to a payout as a separate line)
  const credits = await creditsByInvestment(list.map((i) => i.id as string));
  const refOf = new Map(list.map((i) => [i.id as string, i.reference]));
  const bonuses = Array.from(credits.entries()).flatMap(([invId, rows]) =>
    rows.map((b) => ({ id: b.id, amount: b.amount, creditedAt: b.creditedAt, referredFirstName: b.referredFirstName, payoutReference: refOf.get(invId) ?? null })),
  );
  res.json({
    investor: {
      id: user.id,
      investorId: user.investorId ?? null,
      name: user.name,
      email: user.email,
      phone: user.phone ?? null,
      country: user.country ?? null,
      address: user.address ?? null,
      status: user.status,
      hasPassword: Boolean(user.passwordHash),
      lastLoginAt: user.lastLoginAt ?? null,
      createdAt: created(user),
      referralCode: user.referralCode ?? null,
      repayment: user.repayment?.method ? { method: paymentLabel(user.repayment.method as string), details: user.repayment.details ?? '' } : null,
    },
    totalInvested: paid.reduce((sum, i) => sum + i.amount, 0),
    investments: list.map(investmentView),
    bonuses,
  });
});

router.patch('/investors/:id', async (req, res) => {
  const { status } = z.object({ status: z.enum(['active', 'suspended']) }).parse(req.body);
  const user = await User.findOneAndUpdate({ _id: oid(req.params.id), role: 'investor' }, { status }, { new: true });
  if (!user) throw new HttpError(404, 'Investor not found');
  await audit(req, 'investor_status_changed', { investor: user.email, status });
  res.json({ ok: true, status: user.status });
});

/* ---------------- Add an investor by hand ---------------- */
const planIds = PLANS.map((p) => p.id) as [string, ...string[]];
const methodIds = PAYMENT_METHODS.map((m) => m.id) as [string, ...string[]];

/**
 * An admin enters an investor (and, if wanted, the investment) manually, for example someone who invested outside the
 * website. The investor gets the usual "create your password" e-mail. There is no online e-signature for these
 * investments, so no signed-agreement PDF is generated (an admin can upload the agreement under Documents).
 */
router.post('/investors', async (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(2, 'Enter the full name'),
      email: z.email('Enter a valid email'),
      phone: z.string().trim().max(40).optional(),
      country: z.string().trim().max(80).optional(),
      address: z.string().trim().max(300).optional(),
      sendEmail: z.boolean().default(true),
      investment: z
        .object({
          amount: z.number().positive('Enter the amount').max(10_000_000),
          planId: z.enum(planIds, 'Choose an investment plan'),
          method: z.enum(methodIds, 'Choose a payment method'),
          status: z.enum(['paid', 'pending']),
          startDate: z.string().optional(),
        })
        .optional(),
    })
    .parse(req.body);
  const email = body.email.toLowerCase();
  if (await User.exists({ email })) throw new HttpError(409, 'There is already an account with this email address');

  // check everything before anything is saved
  let start = new Date();
  const inv = body.investment;
  if (inv?.status === 'paid' && inv.startDate) {
    start = new Date(inv.startDate);
    if (Number.isNaN(start.getTime())) throw new HttpError(400, 'Enter a valid start date');
    if (start.getTime() > Date.now() + 24 * 3600 * 1000) throw new HttpError(400, 'The start date cannot be in the future');
  }

  const me = await User.findById(req.auth!.id);
  const user = await User.create({
    name: body.name,
    email,
    phone: body.phone || undefined,
    country: body.country || undefined,
    address: body.address || undefined,
    role: 'investor',
  });
  await ensureInvestorFields(user);

  let record: InstanceType<typeof Investment> | null = null;
  if (inv) {
    const plan = planById(inv.planId)!;
    const amount = Math.round(inv.amount * 100) / 100;
    const paid = inv.status === 'paid';
    record = await Investment.create({
      reference: `SG-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      user: user._id,
      amount,
      currency: env.CURRENCY,
      method: inv.method,
      status: paid ? 'paid' : 'pending',
      plan: { id: plan.id, months: plan.months, percentage: plan.percentage },
      investor: { fullName: body.name, email, phone: body.phone, country: body.country, address: body.address },
      addedBy: me?.email,
      ...(paid ? { paidAt: start, startDate: start, receivedAmount: amount, confirmedBy: me?.email, payoutDate: addMonths(start, plan.months) } : {}),
    });
  }

  const link = await issueSetupLink(user);
  let sent = false;
  if (body.sendEmail) {
    const invHtml = record
      ? record.status === 'paid'
        ? `<p>Your investment of <strong>${money(record.amount)}</strong> (reference ${record.reference}) is recorded. Plan: ${record.plan?.months} months at ${record.plan?.percentage}%. Start date: ${record.startDate?.toDateString()}. Payout date: ${record.payoutDate?.toDateString()}. Expected total return: <strong>${money(totalReturn(record.amount, record.plan?.percentage ?? 0))}</strong>.</p>`
        : `<p>Your investment of <strong>${money(record.amount)}</strong> (reference ${record.reference}) is registered and waiting for your payment. Please pay with the details below and quote your reference.</p>${instructionsEmailHtml(record.method)}`
      : '';
    sent = await sendMail({
      to: email,
      subject: 'Welcome to Solara Global',
      html: emailLayout(
        'Welcome to Solara Global',
        `${welcomeLetterHtml(true)}<p>Hello ${escHtml(body.name)}, an investor account has been created for you. Your investor ID is <strong>${user.investorId}</strong>.</p>${invHtml}<p>Create your password to sign in to your private investor portal (link valid for 48 hours):</p>${button(link, 'Create my password')}`,
      ),
      text: `Your Solara Global investor account is ready. Create your password: ${link}`,
    });
  }
  await audit(req, 'investor_added_by_admin', { investor: email, investorId: user.investorId, reference: record?.reference ?? null, emailed: sent });
  res.status(201).json({ ok: true, id: user.id, investorId: user.investorId, reference: record?.reference ?? null, emailed: sent, link });
});

/** Removes one investor with everything that belongs to them: investments, signed agreements, uploaded documents. */
async function removeInvestors(filter: Record<string, unknown>) {
  const users = await User.find({ role: 'investor', ...filter }).select('_id');
  const ids = users.map((u) => u._id);
  const invFilter = { user: { $in: ids } };
  const docFilter: Record<string, unknown> = { user: { $in: ids } };
  const docs = await InvestorDocument.find(docFilter).select('filePath');
  docs.forEach((d) => deleteStored(d.filePath));
  const [inv, doc] = await Promise.all([Investment.deleteMany(invFilter), InvestorDocument.deleteMany(docFilter)]);
  const del = await User.deleteMany({ _id: { $in: ids } });
  return { investors: del.deletedCount ?? 0, investments: inv.deletedCount ?? 0, documents: doc.deletedCount ?? 0 };
}

router.delete('/investors/:id', async (req, res) => {
  const user = await User.findOne({ _id: oid(req.params.id), role: 'investor' });
  if (!user) throw new HttpError(404, 'Investor not found');
  const r = await removeInvestors({ _id: user._id });
  await audit(req, 'investor_deleted', { investor: user.email, investorId: user.investorId, ...r });
  res.json({ ok: true, ...r });
});

/**
 * Removes accounts that never funded: no confirmed (paid) investment and created more than `olderThanDays` ago
 * (so someone who registered an hour ago and is about to send the money is not removed). `dryRun` only counts.
 */
async function unfundedFilter(olderThanDays: number) {
  const paidUsers = await Investment.distinct('user', { status: 'paid' });
  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
  return { _id: { $nin: paidUsers }, createdAt: { $lt: cutoff } } as Record<string, unknown>;
}

router.post('/investors/delete-unfunded', async (req, res) => {
  const body = z
    .object({ olderThanDays: z.number().int().min(14, 'Accounts must be at least 14 days old').max(3650).default(14), dryRun: z.boolean().default(false), confirm: z.string().optional() })
    .parse(req.body ?? {});
  const filter = await unfundedFilter(body.olderThanDays);
  if (body.dryRun) {
    const count = await User.countDocuments({ role: 'investor', ...filter });
    return res.json({ ok: true, dryRun: true, count });
  }
  if (body.confirm !== 'DELETE UNFUNDED') throw new HttpError(400, 'Type DELETE UNFUNDED to confirm');
  const r = await removeInvestors(filter);
  await audit(req, 'unfunded_accounts_deleted', { olderThanDays: body.olderThanDays, ...r });
  res.json({ ok: true, ...r });
});

/* ---------------- Payouts: who is paid, when, and how ---------------- */
router.get('/payouts', async (_req, res) => {
  const list = await Investment.find({ status: 'paid', payoutDate: { $ne: null } }).sort({ payoutDate: 1 }).limit(2000);
  const users = await User.find({ _id: { $in: list.map((i) => i.user) } }).select('name email investorId repayment phone');
  const byId = new Map(users.map((u) => [u.id as string, u]));
  const credits = await creditsByInvestment(list.map((i) => i.id as string));
  res.json({
    items: list.map((i) => {
      const u = i.user ? byId.get(String(i.user)) : undefined;
      const pct = i.plan?.percentage ?? 0;
      const bonusCredit = (credits.get(i.id as string)?.length ?? 0) * REFERRAL_BONUS;
      return {
        id: i.id as string,
        reference: i.reference,
        investorId: u?.investorId ?? null,
        name: u?.name ?? i.investor?.fullName ?? '',
        email: u?.email ?? i.investor?.email ?? '',
        phone: u?.phone ?? i.investor?.phone ?? null,
        amount: i.amount,
        currency: i.currency,
        months: i.plan?.months ?? null,
        percentage: pct || null,
        totalReturn: totalReturn(i.amount, pct),
        referralBonus: bonusCredit, // referral bonuses credited to this payout, shown as a separate line
        totalPayout: Math.round((totalReturn(i.amount, pct) + bonusCredit) * 100) / 100,
        startDate: i.startDate ?? null,
        payoutDate: i.payoutDate ?? null,
        repayment: u?.repayment?.method ? { method: paymentLabel(u.repayment.method as string), details: u.repayment.details ?? '' } : null,
        paidOutAt: i.payoutPaidAt ?? null,
        paidOutBy: i.payoutPaidBy ?? null,
      };
    }),
  });
});

/** Referral bonus paid to the person who referred an investor, once the referred investor's payment is confirmed. */
/** Who brought in whom: every investment made with a referral code, grouped by the referrer by the admin screen. */
router.get('/referrals', async (_req, res) => {
  const list = await Investment.find({ referredBy: { $exists: true, $ne: null } }).sort({ createdAt: -1 }).limit(1000);
  const ids = Array.from(new Set(list.map((i) => String(i.referredBy))));
  const referrers = await User.find({ _id: { $in: ids } });
  const byId = new Map(referrers.map((u) => [String(u._id), u]));
  res.json({
    bonus: REFERRAL_BONUS,
    items: list.map((i) => {
      const r = byId.get(String(i.referredBy));
      return {
        id: i.id,
        reference: i.reference,
        referredName: i.investor?.fullName ?? '',
        referredEmail: i.investor?.email ?? '',
        amount: i.amount,
        currency: i.currency,
        status: i.status,
        createdAt: created(i),
        paidAt: i.paidAt ?? null,
        referrer: r ? { id: r.id, investorId: r.investorId ?? null, name: r.name, email: r.email, code: r.referralCode ?? null, repayment: r.repayment?.method ? { method: paymentLabel(r.repayment.method as string), details: r.repayment.details ?? '' } : null } : null,
        bonusPaidAt: i.referralBonusPaidAt ?? null,
        bonusPaidBy: i.referralBonusPaidBy ?? null,
        bonusMethod: i.referralBonusMethod ?? null,
      };
    }),
  });
});

router.post('/referrals/:id/mark-paid', async (req, res) => {
  const { undo, method } = z.object({ undo: z.boolean().default(false), method: z.enum(['account', 'zelle', 'crypto', 'other']).default('other') }).parse(req.body ?? {});
  const me = await User.findById(req.auth!.id);
  const rowFilter = { _id: oid(req.params.id), status: 'paid', referredBy: { $exists: true, $ne: null } };
  const current = await Investment.findOne(rowFilter);
  if (!current) throw new HttpError(404, 'Referral not found (the referred investor\'s payment must be confirmed first)');

  let creditedTo: string | undefined;
  if (undo) {
    // an undo is refused once the payout that carries the $30 has been paid out
    if (current.referralBonusCreditedTo) {
      const target = await Investment.findById(current.referralBonusCreditedTo);
      if (target?.payoutPaidAt) throw new HttpError(409, 'That payout has already been marked as paid, so this bonus can no longer be undone. Adjust it by hand instead.');
    }
  } else if (method === 'account') {
    // "credited to their account": the $30 is added, as its own line, to the referrer's next unpaid payout
    const mine = await Investment.find({ user: current.referredBy, status: 'paid', payoutDate: { $ne: null }, payoutPaidAt: { $exists: false } }).sort({ payoutDate: 1 }).limit(1);
    if (!mine[0]) throw new HttpError(400, 'This investor has no running investment with an unpaid payout to add the $30 to. Choose Zelle, crypto or "Paid another way" instead.');
    creditedTo = mine[0].id as string;
  }

  const inv = await Investment.findOneAndUpdate(
    rowFilter,
    undo
      ? { $unset: { referralBonusPaidAt: 1, referralBonusPaidBy: 1, referralBonusMethod: 1, referralBonusCreditedTo: 1 } }
      : creditedTo
        ? { referralBonusPaidAt: new Date(), referralBonusPaidBy: me?.email, referralBonusMethod: method, referralBonusCreditedTo: creditedTo }
        : { referralBonusPaidAt: new Date(), referralBonusPaidBy: me?.email, referralBonusMethod: method, $unset: { referralBonusCreditedTo: 1 } },
    { new: true },
  );
  if (!inv) throw new HttpError(404, 'Referral not found (the referred investor\'s payment must be confirmed first)');
  await audit(req, undo ? 'referral_bonus_unmarked' : 'referral_bonus_marked_paid', { reference: inv.reference, method: undo ? null : method, addedToPayoutOf: creditedTo ?? null });
  res.json({ ok: true });
});

router.post('/payouts/:id/mark-paid', async (req, res) => {
  const { undo } = z.object({ undo: z.boolean().default(false) }).parse(req.body ?? {});
  const me = await User.findById(req.auth!.id);
  const inv = await Investment.findOneAndUpdate(
    { _id: oid(req.params.id), status: 'paid' },
    undo ? { $unset: { payoutPaidAt: 1, payoutPaidBy: 1 } } : { payoutPaidAt: new Date(), payoutPaidBy: me?.email },
    { new: true },
  );
  if (!inv) throw new HttpError(404, 'Investment not found');
  await audit(req, undo ? 'payout_unmarked' : 'payout_marked_paid', { reference: inv.reference });
  res.json({ ok: true, paidOutAt: inv.payoutPaidAt ?? null });
});

router.delete('/messages/:id', async (req, res) => {
  const m = await Message.findByIdAndDelete(oid(req.params.id));
  if (m) await audit(req, 'inquiry_deleted', { from: m.email });
  res.json({ ok: true });
});

/** New one-time "create your password" link (also used when the first e-mail never arrived). */
async function issueSetupLink(user: InstanceType<typeof User>) {
  const t = createOneTimeToken();
  user.setupTokenHash = t.hash;
  user.setupTokenExpires = t.expires;
  await user.save();
  return `${env.WEB_URL}/set-password?email=${encodeURIComponent(user.email)}&token=${t.token}${user.investorId ? `&id=${encodeURIComponent(user.investorId)}` : ''}`;
}

router.post('/investors/:id/resend-setup', async (req, res) => {
  const user = await User.findOne({ _id: oid(req.params.id), role: 'investor' });
  if (!user) throw new HttpError(404, 'Investor not found');
  await ensureInvestorFields(user);
  const link = await issueSetupLink(user);
  const sent = await sendMail({
    to: user.email,
    subject: 'Create your Solara Global password',
    html: emailLayout('Create your password', `<p>Hello ${escHtml(user.name)}, use the button below to create your password and sign in to your investor portal (valid for 48 hours).</p>${button(link, 'Create my password')}`),
    text: `Create your password: ${link}`,
  });
  await audit(req, 'setup_link_resent', { investor: user.email });
  res.json({ ok: true, emailed: sent, link });
});

/* ---------------- Admin team (who can sign in to this panel) ---------------- */
router.get('/team', async (req, res) => {
  const admins = await User.find({ role: 'admin' }).sort({ createdAt: 1 });
  res.json({
    me: req.auth!.id,
    items: admins.map((a) => ({ id: a.id, name: a.name, email: a.email, status: a.status, hasPassword: Boolean(a.passwordHash), lastLoginAt: a.lastLoginAt ?? null, createdAt: created(a) })),
  });
});

/** Invites a new admin: they get an e-mail with a link to create their own password. The link is also returned so it can be shared by hand. */
router.post('/team', async (req, res) => {
  const body = z.object({ name: z.string().trim().min(2, 'Enter the name'), email: z.email('Enter a valid email') }).parse(req.body);
  const email = body.email.toLowerCase();
  if (await User.exists({ email })) throw new HttpError(409, 'There is already an account with this email address');
  const user = await User.create({ name: body.name, email, role: 'admin' });
  const link = await issueSetupLink(user);
  const sent = await sendMail({
    to: email,
    subject: 'You have been added as an admin of Solara Global',
    html: emailLayout('Your admin access', `<p>Hello ${escHtml(body.name)}, you have been given access to the Solara Global admin panel. Create your password with the button below (valid for 48 hours), then sign in at ${env.WEB_URL}/login.</p>${button(link, 'Create my password')}`),
    text: `Create your admin password: ${link}`,
  });
  await audit(req, 'admin_added', { admin: email });
  res.status(201).json({ id: user.id, emailed: sent, link });
});

router.post('/team/:id/resend-setup', async (req, res) => {
  const user = await User.findOne({ _id: oid(req.params.id), role: 'admin' });
  if (!user) throw new HttpError(404, 'Admin not found');
  const link = await issueSetupLink(user);
  const sent = await sendMail({
    to: user.email,
    subject: 'Create your Solara Global admin password',
    html: emailLayout('Your admin access', `<p>Use the button below to create a new password (valid for 48 hours).</p>${button(link, 'Create my password')}`),
    text: `Create your admin password: ${link}`,
  });
  await audit(req, 'admin_setup_resent', { admin: user.email });
  res.json({ ok: true, emailed: sent, link });
});

router.delete('/team/:id', async (req, res) => {
  const target = await User.findOne({ _id: oid(req.params.id), role: 'admin' });
  if (!target) throw new HttpError(404, 'Admin not found');
  if (target.id === req.auth!.id) throw new HttpError(400, 'You cannot remove your own account. Ask another admin to do it.');
  const others = await User.countDocuments({ role: 'admin', status: 'active', _id: { $ne: target._id } });
  if (others < 1) throw new HttpError(400, 'At least one admin must remain');
  await User.deleteOne({ _id: target._id });
  await audit(req, 'admin_removed', { admin: target.email });
  res.json({ ok: true });
});

/* ---------------- Reports ---------------- */
router.post('/reports', uploader('reports').single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a file to upload');
  const body = z.object({ title: z.string().trim().min(2), period: z.string().trim().optional() }).parse(req.body);
  const report = await Report.create({
    ...body,
    filePath: `reports/${req.file.filename}`,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    data: readForDbCopy(`reports/${req.file.filename}`),
    uploadedBy: req.auth!.id,
  });
  await audit(req, 'report_uploaded', { title: body.title });
  res.status(201).json({ id: report.id });
});

router.delete('/reports/:id', async (req, res) => {
  const r = await Report.findByIdAndDelete(oid(req.params.id));
  if (r) {
    deleteStored(r.filePath);
    await audit(req, 'report_deleted', { title: r.title });
  }
  res.json({ ok: true });
});

/* ---------------- Updates ---------------- */
router.post('/updates', async (req, res) => {
  const body = z.object({ title: z.string().trim().min(3).max(150), body: z.string().trim().min(5).max(10000) }).parse(req.body);
  const u = await Update.create({ ...body, author: req.auth!.id });
  await audit(req, 'update_posted', { title: body.title });
  res.status(201).json({ id: u.id });
});

router.delete('/updates/:id', async (req, res) => {
  const u = await Update.findByIdAndDelete(oid(req.params.id));
  if (u) await audit(req, 'update_deleted', { title: u.title });
  res.json({ ok: true });
});

/* ---------------- Documents (shared or for one investor) ---------------- */
router.post('/documents', uploader('documents').single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a file to upload');
  const body = z.object({ title: z.string().trim().min(2), category: z.string().trim().optional(), userId: z.string().optional() }).parse(req.body);
  const doc = await InvestorDocument.create({
    title: body.title,
    category: body.category || 'General',
    user: body.userId ? oid(body.userId) : undefined,
    filePath: `documents/${req.file.filename}`,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    data: readForDbCopy(`documents/${req.file.filename}`),
  });
  await audit(req, 'document_uploaded', { title: body.title, userId: body.userId ?? 'all' });
  res.status(201).json({ id: doc.id });
});

/** Documents the admin has uploaded (shared with everyone or for one investor) */
router.get('/documents', async (_req, res) => {
  const list = await InvestorDocument.find({ kind: 'general' }).sort({ createdAt: -1 }).limit(500);
  const ids = Array.from(new Set(list.filter((d) => d.user).map((d) => String(d.user))));
  const users = ids.length ? await User.find({ _id: { $in: ids } }) : [];
  const byId = new Map(users.map((u) => [String(u._id), u]));
  res.json({
    items: list.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      size: d.size ?? 0,
      fileName: d.originalName,
      createdAt: created(d),
      visibleTo: d.user ? (byId.get(String(d.user))?.name ?? 'One investor') : 'All investors',
    })),
  });
});

router.delete('/documents/:id', async (req, res) => {
  const d = await InvestorDocument.findOne({ _id: oid(req.params.id), kind: 'general' });
  if (d) {
    deleteStored(d.filePath);
    await InvestorDocument.findByIdAndDelete(d.id);
    await audit(req, 'document_deleted', { title: d.title });
  }
  res.json({ ok: true });
});

/* ---------------- Transactions ---------------- */
router.get('/transactions', async (req, res) => {
  const { status } = z.object({ status: z.enum(['pending', 'paid', 'failed', 'refunded']).optional() }).parse(req.query);
  const list = await Investment.find(status ? { status } : {}).sort({ createdAt: -1 }).limit(500);
  res.json({
    items: list.map((i) => ({
      id: i.id,
      reference: i.reference,
      name: i.investor?.fullName,
      email: i.investor?.email,
      amount: i.amount,
      // set when the admin confirmed a payment whose received amount differed from what the investor registered
      requestedAmount: i.requestedAmount ?? null,
      receivedAmount: i.receivedAmount ?? null,
      confirmedBy: i.confirmedBy ?? null,
      currency: i.currency,
      status: i.status,
      method: i.method ?? null,
      percentage: i.plan?.percentage ?? null,
      months: i.plan?.months ?? null,
      createdAt: created(i),
      paidAt: i.paidAt ?? null,
      agreementId: i.agreement ? String(i.agreement) : null,
    })),
  });
});

/** The team received the money (wire or crypto): confirm it. Starts the plan and emails the investor. */
router.post('/transactions/:id/confirm', async (req, res) => {
  // receivedAmount = what actually arrived in the bank / wallet. Leave it out to confirm exactly the registered amount.
  const body = z.object({ receivedAmount: z.number().positive('Enter the amount received').max(10_000_000).optional() }).parse(req.body ?? {});
  const before = await Investment.findById(oid(req.params.id));
  if (!before) throw new HttpError(404, 'Transaction not found');
  const me = await User.findById(req.auth!.id);
  const inv = await confirmPayment(before.id, { receivedAmount: body.receivedAmount, adminEmail: me?.email });
  if (!inv) throw new HttpError(404, 'Transaction not found');
  await audit(req, 'payment_confirmed', { reference: inv.reference, registered: before.amount, received: inv.receivedAmount ?? inv.amount, differs: inv.requestedAmount != null });
  res.json({ ok: true, status: inv.status, amount: inv.amount, requestedAmount: inv.requestedAmount ?? null });
});

router.post('/transactions/:id/reject', async (req, res) => {
  const inv = await Investment.findOneAndUpdate({ _id: oid(req.params.id), status: 'pending' }, { status: 'failed' }, { new: true });
  if (!inv) throw new HttpError(404, 'Only a processing transaction can be rejected');
  await audit(req, 'payment_rejected', { reference: inv.reference });
  res.json({ ok: true, status: inv.status });
});

/* ---------------- Export data (CSV) ---------------- */
router.get('/export/:type', async (req, res) => {
  const type = String(req.params.type).replace(/\.csv$/, '');
  let csv: string;
  if (type === 'investors') {
    const users = await User.find({ role: 'investor' }).sort({ createdAt: 1 });
    const totals = await Investment.groupStats({ where: { status: 'paid' }, by: 'user', sum: 'amount' });
    const m = new Map(totals.map((t) => [String(t._id), t]));
    csv = toCsv(
      ['Investor ID', 'Name', 'Email', 'Phone', 'Country', 'Status', 'Investments', 'Total invested', 'Joined'],
      users.map((u) => [u.investorId, u.name, u.email, u.phone, u.country, u.status, m.get(u.id)?.count ?? 0, m.get(u.id)?.total ?? 0, created(u).toISOString()]),
    );
  } else if (type === 'transactions') {
    const list = await Investment.find().sort({ createdAt: 1 });
    csv = toCsv(
      ['Reference', 'Investor', 'Email', 'Amount', 'Currency', 'Percentage', 'Months', 'Total return', 'Status', 'Method', 'Created', 'Start date', 'Payout date'],
      list.map((i) => [i.reference, i.investor?.fullName, i.investor?.email, i.amount, i.currency, i.plan?.percentage, i.plan?.months, i.plan?.percentage === undefined || i.plan?.percentage === null ? '' : totalReturn(i.amount, i.plan.percentage), i.status, paymentLabel(i.method), created(i).toISOString(), i.startDate?.toISOString(), i.payoutDate?.toISOString()]),
    );
  } else throw new HttpError(404, 'Unknown export');
  await audit(req, 'data_exported', { type });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="solara-${type}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('﻿' + csv);
});

/* ---------------- Security monitoring ---------------- */
router.get('/security', async (_req, res) => {
  const since = new Date(Date.now() - 24 * 3600 * 1000);
  const [logs, failed24h, success24h, locked, suspended] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).limit(1000),
    AuditLog.countDocuments({ action: 'login_failed', createdAt: { $gte: since } }),
    AuditLog.countDocuments({ action: 'login_success', createdAt: { $gte: since } }),
    User.countDocuments({ lockUntil: { $gt: new Date() } }),
    User.countDocuments({ status: 'suspended' }),
  ]);
  res.json({
    stats: { failed24h, success24h, locked, suspended },
    logs: logs.map((l) => ({ id: l.id, action: l.action, actorEmail: l.actorEmail ?? null, ip: l.ip ?? null, meta: l.meta ?? null, createdAt: created(l) })),
  });
});

export default router;
