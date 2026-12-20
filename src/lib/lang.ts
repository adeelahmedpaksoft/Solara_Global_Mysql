'use client';
import { useSyncExternalStore } from 'react';

export const LANG_CODES = ['en', 'ar', 'fr', 'es', 'pt', 'it', 'ur'] as const;

/** The language the visitor chose (Google's "googtrans" cookie, e.g. "/en/ar"). English when nothing is set. */
export function readLang(): string {
  if (typeof document === 'undefined') return 'en';
  const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[a-z-]+\/([a-z-]+)/i);
  return (LANG_CODES as readonly string[]).includes(m?.[1] ?? '') ? (m![1] as string) : 'en';
}

const subscribe = () => () => {};
/** Current language in a component. English on the server and while hydrating, then the real value. */
export function useLang(): string {
  return useSyncExternalStore(subscribe, readLang, () => 'en');
}

/**
 * Every place a googtrans cookie can live. Google's translator also writes it on the PARENT domain
 * (e.g. ".solaraglobal.us"), which is why going back to English failed on the custom domain: only the
 * cookie on the exact host was removed. On *.vercel.app there is no parent domain, so it always worked there.
 */
function cookieDomains(host: string): (string | undefined)[] {
  const out: (string | undefined)[] = [undefined, host, `.${host}`];
  const parts = host.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const d = parts.slice(i).join('.');
    out.push(d, `.${d}`);
  }
  return out;
}

export function setTranslateCookie(lang: string) {
  const expire = 'Thu, 01 Jan 1970 00:00:00 GMT';
  for (const d of cookieDomains(window.location.hostname)) {
    document.cookie = `googtrans=; expires=${expire}; max-age=0; path=/${d ? `; domain=${d}` : ''}`;
  }
  if (lang !== 'en') document.cookie = `googtrans=/en/${lang}; path=/`;
}
