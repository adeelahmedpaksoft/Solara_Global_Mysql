import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config';
import { audit } from '../lib/audit';
import { HttpError } from '../lib/errors';
import { ensureInvestorFields } from '../lib/ids';
import { emailLayout, sendMail } from '../lib/mailer';
import { totalReturn } from '../lib/plans';
import { REFERRAL_BONUS, creditsByInvestment } from '../lib/referral';
import { requireAuth } from '../middleware/auth';
import { Investment, InvestorDocument, Message, Report, Update, User } from '../models';

const router = Router();
router.use(requireAuth);

const created = (x: unknown) => (x as { createdAt: Date }).createdAt;

export const investmentView = (i: InstanceType<typeof Investment>) => {
  const percentage = i.plan?.percentage ?? null;
  return {
    id: i.id as string,
    reference: i.reference,
    amount: i.amount,
    currency: i.currency,
    status: i.status,
    method: i.method ?? null,
    percentage,
    months: i.plan?.months ?? null,
    totalReturn: percentage === null ? null : totalReturn(i.amount, percentage),
    startDate: i.startDate ?? null,
    payoutDate: i.payoutDate ?? null,
    paidAt: i.paidAt ?? null,
    createdAt: created(i),
    agreementId: i.agreement ? String(i.agreement) : null,
  };
};

/** Dashboard overview */
router.get('/summary', async (req, res) => {
  const mine = await Investment.find({ user: req.auth!.id }).sort({ createdAt: -1 });
  const paid = mine.filter((i) => i.status === 'paid');
  const [updates, report] = await Promise.all([Update.find().sort({ createdAt: -1 }).limit(3), Report.findOne().sort({ createdAt: -1 })]);
  res.json({
    // limited access while processing: the amount is visible, confirmed totals only count paid investments
    totalInvested: paid.reduce((sum, i) => sum + i.amount, 0),
    processingAmount: mine.filter((i) => i.status === 'pending').reduce((sum, i) => sum + i.amount, 0),
    investmentCount: paid.length,
    pendingCount: mine.filter((i) => i.status === 'pending').length,
    lastPaymentAt: paid[0]?.paidAt ?? null,
    currency: mine[0]?.currency ?? 'usd',
    latestUpdates: updates.map((u) => ({ id: u.id, title: u.title, body: u.body, createdAt: created(u) })),
    latestReport: report ? { id: report.id, title: report.title, period: report.period } : null,
  });
});

/** Investment summary + payment history both read this list */
router.get('/investments', async (req, res) => {
  const list = await Investment.find({ user: req.auth!.id }).sort({ createdAt: -1 });
  const credits = await creditsByInvestment(list.map((i) => i.id as string));
  const refOf = new Map(list.map((i) => [i.id as string, i.reference]));
  const payoutOf = new Map(list.map((i) => [i.id as string, i.payoutDate ? new Date(i.payoutDate as unknown as string).toISOString() : null]));
  const items = list.map((i) => {
    const view = investmentView(i);
    const mine = credits.get(i.id as string) ?? [];
    const referralBonus = mine.length * REFERRAL_BONUS;
    return { ...view, referralBonus, totalPayout: view.totalReturn === null ? null : Math.round((view.totalReturn + referralBonus) * 100) / 100 };
  });
  // every credited bonus as its own line (shown in Payment History)
  const bonuses = Array.from(credits.entries()).flatMap(([invId, rows]) =>
    rows.map((b) => ({ id: b.id, amount: b.amount, creditedAt: b.creditedAt, referredFirstName: b.referredFirstName, investmentId: invId, payoutReference: refOf.get(invId) ?? null, payoutDate: payoutOf.get(invId) ?? null })),
  );
  res.json({ items, bonuses });
});

/** Private project updates (any signed-in user) */
router.get('/updates', async (_req, res) => {
  const list = await Update.find().sort({ createdAt: -1 }).limit(100);
  res.json({ items: list.map((u) => ({ id: u.id, title: u.title, body: u.body, createdAt: created(u) })) });
});

router.get('/reports', async (_req, res) => {
  const list = await Report.find().sort({ createdAt: -1 });
  res.json({ items: list.map((r) => ({ id: r.id, title: r.title, period: r.period ?? null, size: r.size ?? 0, fileName: r.originalName, createdAt: created(r) })) });
});

/** Documents the team shared with every investor, or only with this investor */
router.get('/documents', async (req, res) => {
  const list = await InvestorDocument.find({ kind: 'general', $or: [{ user: { $exists: false } }, { user: req.auth!.id }] }).sort({ createdAt: -1 });
  res.json({ items: list.map((d) => ({ id: d.id, title: d.title, category: d.category, size: d.size ?? 0, fileName: d.originalName, createdAt: created(d) })) });
});

/** Signed agreements storage */
router.get('/agreements', async (req, res) => {
  const list = await InvestorDocument.find({ kind: 'agreement', user: req.auth!.id }).sort({ createdAt: -1 });
  res.json({ items: list.map((d) => ({ id: d.id, title: d.title, category: d.category, size: d.size ?? 0, fileName: d.originalName, createdAt: created(d) })) });
});

/** Referral program: my code, my link and the investors who joined with it (first names only, no amounts). */
router.get('/referral', async (req, res) => {
  const user = await User.findById(req.auth!.id);
  if (!user) throw new HttpError(401, 'Not authenticated');
  await ensureInvestorFields(user);
  const referred = user.referralCode ? await Investment.find({ referredBy: user._id }).sort({ createdAt: -1 }).limit(200) : [];
  res.json({
    code: user.referralCode ?? null,
    link: user.referralCode ? `${env.WEB_URL}/invest?ref=${encodeURIComponent(user.referralCode)}` : null,
    total: referred.length,
    confirmed: referred.filter((i) => i.status === 'paid').length,
    bonus: REFERRAL_BONUS,
    // the bonus is earned once the referred investor's payment is confirmed, and "paid" once an admin has sent it
    earned: referred.filter((i) => i.status === 'paid').length * REFERRAL_BONUS,
    paidOut: referred.filter((i) => i.status === 'paid' && i.referralBonusPaidAt).length * REFERRAL_BONUS,
    items: referred.map((i) => ({
      id: i.id,
      name: (i.investor?.fullName ?? 'Investor').split(' ')[0],
      status: i.status,
      createdAt: created(i),
      bonusStatus: i.status !== 'paid' ? 'not_yet' : i.referralBonusPaidAt ? 'paid' : 'earned',
      bonusPaidAt: i.status === 'paid' ? i.referralBonusPaidAt ?? null : null,
      bonusMethod: i.status === 'paid' && i.referralBonusPaidAt ? i.referralBonusMethod ?? null : null,
    })),
  });
});

/** "Contact us" pop-up in the portal: stored and e-mailed to the customer-service address. */
const supportLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
router.post('/support', supportLimiter, async (req, res) => {
  const body = z
    .object({ subject: z.string().trim().min(3, 'Please add a subject').max(150), message: z.string().trim().min(10, 'Please write a little more').max(5000) })
    .parse(req.body);
  const user = await User.findById(req.auth!.id);
  if (!user) throw new HttpError(401, 'Not authenticated');
  await ensureInvestorFields(user);
  await Message.create({ name: user.name, email: user.email, subject: `[Portal] ${body.subject}`, message: body.message });
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  await sendMail({
    to: env.SUPPORT_EMAIL,
    replyTo: user.email,
    subject: `Investor question: ${body.subject}`,
    html: emailLayout(
      'Question from an investor',
      `<p><strong>${esc(user.name)}</strong> · ${esc(user.email)} · Investor ID <strong>${esc(user.investorId ?? '')}</strong></p><p><strong>${esc(body.subject)}</strong></p><p>${esc(body.message).replace(/\n/g, '<br>')}</p>`,
    ),
    text: `From ${user.name} <${user.email}> (${user.investorId}):\n${body.subject}\n\n${body.message}`,
  });
  await audit(req, 'support_message_sent', { subject: body.subject });
  res.json({ ok: true });
});

export default router;
