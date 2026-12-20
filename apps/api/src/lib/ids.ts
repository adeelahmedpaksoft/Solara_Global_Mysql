import crypto from 'node:crypto';
import { nextSeq } from '../db/orm';
import { User } from '../models';

/** Sequential, unique investor number such as INV-100001. */
export async function nextInvestorId() {
  return `INV-${100000 + (await nextSeq('investor'))}`;
}

/** Short, unambiguous referral code such as SG-7KQ2XM (no 0/O/1/I). */
export async function newReferralCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = 'SG-' + Array.from(crypto.randomBytes(6), (b) => alphabet[b % alphabet.length]).join('');
    if (!(await User.exists({ referralCode: code }))) return code;
  }
  throw new Error('Could not generate a referral code');
}

/** Gives older accounts (created before these fields existed) their investor ID and referral code. */
export async function ensureInvestorFields(user: InstanceType<typeof User>) {
  if (user.role !== 'investor') return user;
  let changed = false;
  if (!user.investorId) { user.investorId = await nextInvestorId(); changed = true; }
  if (!user.referralCode) { user.referralCode = await newReferralCode(); changed = true; }
  if (changed) await user.save();
  return user;
}
