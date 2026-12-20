/**
 * Investment plans offered at checkout (step 2 "Investment plan").
 * The longer the investment, the bigger the return.
 *
 * Plans and percentages supplied by the client (Available Investment Plans table).
 *     `percentage` is the TOTAL return over the whole term (not per year).
 *     Edit this one list and the checkout, portal, admin and emails all follow.
 */
export const PLANS = [
  { id: 'p9', months: 9, percentage: 11 },
  { id: 'p12', months: 12, percentage: 12 },
  { id: 'p18', months: 18, percentage: 19 },
  { id: 'p24', months: 24, percentage: 26 },
  { id: 'p30', months: 30, percentage: 35 },
  { id: 'p36', months: 36, percentage: 42 },
] as const;

export type PlanId = (typeof PLANS)[number]['id'];
export const planById = (id?: string | null) => PLANS.find((p) => p.id === id);

/** Payment methods an investor can choose. Instructions are sent by the Solara Global team after submission. */
export const PAYMENT_METHODS = [
  { id: 'bank_wire', label: 'Bank Wire' },
  { id: 'crypto', label: 'Cryptocurrency Payment' },
  { id: 'zelle', label: 'Zelle' },
] as const;
/** PayPal was removed as a payment method (Dec 2026). Old investments may still carry paypal / bank_ach / remitly / moneygram / xoom / western_union: their labels are kept in paymentLabel below. */
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]['id'];
export const paymentLabel = (id?: string | null) => (PAYMENT_METHODS.find((m) => m.id === id)?.label ?? ({ paypal: 'PayPal', bank_ach: 'Bank ACH', remitly: 'Remitly', moneygram: 'MoneyGram', xoom: 'Xoom', western_union: 'Western Union' } as Record<string, string>)[id ?? ''] ?? id) ?? '—';

export function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Total return = invested capital + the plan's percentage on it (paid out on the payout date). */
export const totalReturn = (amount: number, percentage: number) => Math.round(amount * (1 + percentage / 100) * 100) / 100;
