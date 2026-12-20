import { money } from '@/lib/format';

/**
 * A dollar amount. Marked notranslate so the page translator (Google) never rewrites it: before this, Portuguese showed
 * "R$ 507", French "50 $" and the summary could freeze on an old number. Amounts are always plain USD: $1,234.50.
 */
export function Money({ v, currency }: { v: number; currency?: string }) {
  return <span translate="no" className="notranslate">{money(v, currency)}</span>;
}

/**
 * Text that changes while the visitor types or picks something (summary lines, plan labels). The translator replaces the
 * text node it has translated, and React would then keep updating the old, detached node, so the screen froze on an
 * earlier value. Using the text as the key makes React swap the whole element on every change, which stays correct.
 */
export function Live({ children }: { children: string }) {
  return <span key={children}>{children}</span>;
}
