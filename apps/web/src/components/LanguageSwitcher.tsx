'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { readLang, setTranslateCookie } from '@/lib/lang';

/**
 * Language selector: English + Arabic, French, Spanish, Portuguese, Italian and Urdu.
 * The pages are translated in the browser by the Google Website Translator (free). Our own dropdown replaces
 * Google's toolbar: choosing a language stores the standard "googtrans" cookie and reloads the page.
 */
export const LANGUAGES = [
  { code: 'en', label: 'English', rtl: false },
  { code: 'ar', label: 'العربية', rtl: true },
  { code: 'fr', label: 'Français', rtl: false },
  { code: 'es', label: 'Español', rtl: false },
  { code: 'pt', label: 'Português', rtl: false },
  { code: 'it', label: 'Italiano', rtl: false },
  { code: 'ur', label: 'اردو', rtl: true },
] as const;

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate: { TranslateElement: new (opts: Record<string, unknown>, id: string) => unknown } };
  }
}

/** Known fix: Google Translate wraps text in <font> tags, which makes React throw when it updates the page. */
function patchDomForTranslate() {
  if ((Node.prototype as unknown as { __patched?: boolean }).__patched) return;
  (Node.prototype as unknown as { __patched?: boolean }).__patched = true;
  const origRemove = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return origRemove.call(this, child) as T;
  };
  const origInsert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return node;
    return origInsert.call(this, node, ref) as T;
  };
}

function loadTranslator() {
  if (document.getElementById('google-translate-script')) return;
  patchDomForTranslate();
  const holder = document.createElement('div');
  holder.id = 'google_translate_element';
  document.body.appendChild(holder);
  window.googleTranslateElementInit = () => {
    new window.google!.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: 'ar,fr,es,pt,it,ur', autoDisplay: false }, 'google_translate_element');
  };
  const s = document.createElement('script');
  s.id = 'google-translate-script';
  s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  s.async = true;
  document.body.appendChild(s);
}

export function LanguageSwitcher({ variant = 'desktop' }: { variant?: 'desktop' | 'mobile' }) {
  const [lang, setLang] = useState('en');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const l = readLang();
    setLang(l);
    const meta = LANGUAGES.find((x) => x.code === l);
    document.documentElement.dir = meta?.rtl ? 'rtl' : 'ltr'; // Arabic and Urdu read right-to-left
    if (l !== 'en') loadTranslator();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  function choose(code: string) {
    setOpen(false);
    if (code === lang) return;
    setTranslateCookie(code);
    window.location.reload();
  }

  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const list = (
    <ul role="listbox" translate="no" className={`notranslate z-50 min-w-[170px] overflow-hidden rounded-xl border border-white/10 bg-navy-900 py-1 text-sm shadow-xl ${variant === 'desktop' ? 'absolute end-0 top-full mt-2' : 'mt-2'}`}>
      {LANGUAGES.map((l) => (
        <li key={l.code}>
          <button type="button" role="option" aria-selected={l.code === lang} onClick={() => choose(l.code)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-white/85 hover:bg-white/10">
            <span>{l.label}</span>
            {l.code === lang && <Check size={14} className="text-gold-400" />}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={box} className="notranslate relative" translate="no">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label="Change language" className={`inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-2 text-xs font-semibold text-white/90 transition hover:border-gold-400 hover:text-gold-300 ${variant === 'mobile' ? 'w-full justify-center' : ''}`}>
        <Globe size={15} /> {current.label}
      </button>
      {open && list}
    </div>
  );
}
