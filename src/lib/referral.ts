/** Referral bonus, in dollars, owed to the person who referred an investor once that investor's payment is confirmed. */
export const REFERRAL_BONUS = 30;

import { Investment } from '../models';

export interface BonusCredit {
  id: string; // the referred investment that earned the bonus
  amount: number;
  creditedAt: Date | null;
  referredFirstName: string;
}

/**
 * Referral bonuses credited "to the account": each one is added, as its own line, to the final payout of one of the
 * referrer's investments. Returns them grouped by that receiving investment id.
 */
export async function creditsByInvestment(investmentIds: string[]): Promise<Map<string, BonusCredit[]>> {
  const map = new Map<string, BonusCredit[]>();
  if (!investmentIds.length) return map;
  const rows = await Investment.find({ referralBonusCreditedTo: { $in: investmentIds }, referralBonusPaidAt: { $ne: null } }).sort({ referralBonusPaidAt: 1 });
  for (const row of rows) {
    const key = String(row.referralBonusCreditedTo);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push({ id: row.id as string, amount: REFERRAL_BONUS, creditedAt: row.referralBonusPaidAt ?? null, referredFirstName: (row.investor?.fullName ?? 'Investor').split(' ')[0] });
  }
  return map;
}
