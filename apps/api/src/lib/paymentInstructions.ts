import { env } from '../config';

/**
 * What an investor sees (and receives by email) after choosing a payment method.
 * The same data feeds the confirmation page and the email, so they can never disagree.
 *
 * ⚠️  These are the client's real payment details (taken from the client's sample pages).
 *     Check every character with the client before going live, especially the bank and wallet numbers.
 *     The Zelle e-mail is fixed in this file (ZELLE_EMAIL below), so an old value left on the host can never show up.
 *     The recipient name can be changed on the host without touching code: PAYMENT_RECIPIENT_NAME.
 */
const ZELLE_EMAIL = 'payments@solaraglobal.us';

export interface Row { label: string; value: string }
export interface Coin { id: string; name: string; symbol: string; network: string; address: string }
export type Instructions =
  | { kind: 'wire'; sections: { title: string; rows: Row[] }[] }
  | { kind: 'crypto'; coins: Coin[] }
  | { kind: 'p2p'; brand: 'zelle'; title: string; rows: Row[] };

const BANK = 'Bank of America, N.A.';
const ACCOUNT_NAME = 'Solara Global Inc';
const ACCOUNT = '291044723327';
// One Ethereum address receives ETH and the ERC-20 tokens (USDT, USDC).
const ETH_ADDRESS = '0xAecD6DD4CaF4Cf4d4128D8721D533562ACfb1b85';
const BTC_ADDRESS = 'bc1q6kz9dquah74hawu534trv8s099hd0g2sked7ru';

export function getInstructions(method?: string | null): Instructions | null {
  switch (method) {
    case 'bank_wire':
      return {
        kind: 'wire',
        sections: [
          { title: 'Domestic Wire Transfer (USA)', rows: [{ label: 'Bank Name', value: BANK }, { label: 'Account Name', value: ACCOUNT_NAME }, { label: 'Wire Routing Number', value: '026009593' }, { label: 'Account Number', value: ACCOUNT }] },
          { title: 'International Wire Transfer (USD)', rows: [{ label: 'Bank Name', value: BANK }, { label: 'Account Name', value: ACCOUNT_NAME }, { label: 'SWIFT Code', value: 'BOFAUS3N' }, { label: 'Account Number', value: ACCOUNT }, { label: 'Bank Address', value: '222 Broadway, New York, NY 10038, USA' }] },
          { title: 'International Wire Transfer (Foreign Currency)', rows: [{ label: 'Bank Name', value: BANK }, { label: 'Account Name', value: ACCOUNT_NAME }, { label: 'SWIFT Code', value: 'BOFAUS6S' }, { label: 'Account Number', value: ACCOUNT }, { label: 'Bank Address', value: '555 California St., San Francisco, CA 94104, USA' }] },
        ],
      };
    case 'crypto':
      return {
        kind: 'crypto',
        coins: [
          { id: 'usdt', name: 'Tether', symbol: 'USDT', network: 'Ethereum (ERC-20)', address: ETH_ADDRESS },
          { id: 'eth', name: 'Ethereum', symbol: 'ETH', network: 'Ethereum (ERC-20)', address: ETH_ADDRESS },
          { id: 'btc', name: 'Bitcoin', symbol: 'BTC', network: 'Bitcoin', address: BTC_ADDRESS },
          { id: 'usdc', name: 'USD Coin', symbol: 'USDC', network: 'Ethereum (ERC-20)', address: ETH_ADDRESS },
        ],
      };
    case 'zelle':
      return { kind: 'p2p', brand: 'zelle', title: 'Zelle® Payment', rows: [{ label: 'Payment Method', value: 'Zelle®' }, { label: 'Recipient Name', value: env.PAYMENT_RECIPIENT_NAME }, { label: 'Zelle Email', value: ZELLE_EMAIL }] };
    default:
      return null;
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const rowsHtml = (rows: Row[]) =>
  `<table style="border-collapse:collapse;width:100%;margin:6px 0 14px">${rows.map((r) => `<tr><td style="padding:5px 10px 5px 0;color:#6b7691;white-space:nowrap;vertical-align:top">${esc(r.label)}</td><td style="padding:5px 0;font-weight:bold;word-break:break-all">${esc(r.value)}</td></tr>`).join('')}</table>`;

/** The same payment details as an HTML block for the confirmation email. */
export function instructionsEmailHtml(method?: string | null): string {
  const i = getInstructions(method);
  if (!i) return '';
  let body = '';
  if (i.kind === 'wire') body = i.sections.map((s) => `<h3 style="margin:18px 0 0;font-size:16px">${esc(s.title)}</h3>${rowsHtml(s.rows)}`).join('');
  else if (i.kind === 'crypto')
    body =
      `<p>Complete your payment using cryptocurrency. Select your coin, copy the wallet address and send the payment on the <strong>correct network</strong>.</p>` +
      i.coins.map((c) => `<h3 style="margin:18px 0 0;font-size:16px">${esc(c.name)} (${c.symbol})</h3>${rowsHtml([{ label: 'Network', value: c.network }, { label: `${c.symbol} Address`, value: c.address }])}`).join('');
  else body = `<h3 style="margin:18px 0 0;font-size:16px">${esc(i.title)}</h3>${rowsHtml(i.rows)}`;
  return `<div style="border:1px solid #e3e8f4;border-radius:10px;padding:6px 18px;margin:16px 0"><h2 style="margin:14px 0 0;font-size:18px">How to pay</h2>${body}</div>`;
}
