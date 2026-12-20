/** Always US dollars in US format, whatever the page language: $507 or $1,800.50 (cents only when there are some). */
export const money = (n: number, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

export const date = (d?: string | Date | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const dateTime = (d?: string | Date | null) =>
  d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export const bytes = (n = 0) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

export const METHOD_LABELS: Record<string, string> = {
  bank_wire: 'Bank Wire',
  bank_ach: 'Bank ACH',
  zelle: 'Zelle',
  paypal: 'PayPal', // removed as a payment method in Dec 2026; kept so old investments still show a label
  crypto: 'Cryptocurrency Payment',
  remitly: 'Remitly',
  xoom: 'Xoom',
  western_union: 'Western Union',
  moneygram: 'MoneyGram',
};
export const methodLabel = (m?: string | null) => (m ? METHOD_LABELS[m] ?? m : '—');

/** An investment that is registered but whose payment is not confirmed yet is shown as "processing". */
export const statusLabel = (s: string) => (s === 'pending' ? 'processing' : s);

/** Capital + the plan's percentage, e.g. $1,000 at 18% -> $1,180. */
export const money2 = (n: number, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
