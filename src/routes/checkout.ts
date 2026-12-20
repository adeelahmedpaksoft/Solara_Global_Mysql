import crypto from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config';
import { audit } from '../lib/audit';
import { HttpError } from '../lib/errors';
import { registerInvestment } from '../lib/fulfill';
import { getInstructions } from '../lib/paymentInstructions';
import { PAYMENT_METHODS, PLANS, planById } from '../lib/plans';
import { Investment, User } from '../models';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

/** Public settings the checkout page needs. */
router.get('/config', (_req, res) => {
  res.json({ minInvestment: env.MIN_INVESTMENT, currency: env.CURRENCY, plans: PLANS, paymentMethods: PAYMENT_METHODS });
});

const planIds = PLANS.map((p) => p.id) as [string, ...string[]];
const methodIds = PAYMENT_METHODS.map((m) => m.id) as [string, ...string[]];

const checkoutSchema = z.object({
  amount: z.number().int('Enter a whole amount').min(env.MIN_INVESTMENT, `Minimum investment is ${env.MIN_INVESTMENT}`).max(10_000_000),
  planId: z.enum(planIds, 'Choose an investment plan'),
  paymentMethod: z.enum(methodIds, 'Choose a payment method'),
  referralCode: z.string().trim().max(30).optional(),
  investor: z.object({
    fullName: z.string().trim().min(2, 'Full name is required'),
    email: z.email('Enter a valid email'),
    phone: z.string().trim().min(5, 'Phone number is required'),
    country: z.string().trim().min(2, 'Country is required'),
    address: z.string().trim().min(5, 'Address is required'),
  }),
  legal: z.object({
    agreement: z.literal(true, 'You must accept the Investment Agreement'),
    ageAuthority: z.literal(true, 'You must accept the Age and Authority Acknowledgment Clause'),
    age18: z.literal(true, 'You must confirm that you are 18 years of age or older'),
    risk: z.literal(true, 'You must accept the Risk Disclosure'),
    accuracy: z.literal(true, 'You must confirm your information is accurate'),
    signatureName: z.string().trim().min(2, 'Type your full name to sign'),
  }),
});

/**
 * Registers the investment. No card is charged here: the investor chose a payment method and our team
 * sends the instructions by email. The account is created at once (limited access, status "processing")
 * and an admin confirms the payment later.
 */
router.post('/', limiter, async (req, res) => {
  const data = checkoutSchema.parse(req.body);
  if (data.legal.signatureName.toLowerCase() !== data.investor.fullName.toLowerCase()) {
    throw new HttpError(400, 'Your electronic signature must match your full name exactly');
  }
  const plan = planById(data.planId)!;

  let referrer: InstanceType<typeof User> | null = null;
  const code = data.referralCode?.toUpperCase();
  if (code) {
    referrer = await User.findOne({ referralCode: code });
    if (!referrer) throw new HttpError(400, 'That referral code was not found. Check it or leave the field empty.');
    if (referrer.email === data.investor.email.toLowerCase()) throw new HttpError(400, 'You cannot use your own referral code');
  }

  const reference = `SG-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const investment = await Investment.create({
    reference,
    amount: data.amount,
    currency: env.CURRENCY,
    method: data.paymentMethod,
    plan: { id: plan.id, months: plan.months, percentage: plan.percentage },
    referredBy: referrer?._id,
    referralCode: referrer ? code : undefined,
    investor: { ...data.investor, email: data.investor.email.toLowerCase() },
    legal: { ...data.legal, acceptedAt: new Date(), ip: req.ip },
  });
  await audit(req, 'investment_registered', { reference, amount: data.amount, method: data.paymentMethod }, { email: data.investor.email });
  await registerInvestment(investment.id);
  res.json({ reference, url: `${env.WEB_URL}/invest/success?ref=${encodeURIComponent(reference)}` });
});

/** The confirmation page reads this (by the random reference). */
router.get('/status', async (req, res) => {
  const q = z.object({ ref: z.string().min(6).max(40) }).parse(req.query);
  const inv = await Investment.findOne({ reference: q.ref });
  if (!inv) throw new HttpError(404, 'Investment not found');
  res.json({ status: inv.status, reference: inv.reference, amount: inv.amount, currency: inv.currency, method: inv.method ?? null, instructions: inv.status === 'paid' ? null : getInstructions(inv.method) });
});

export default router;
