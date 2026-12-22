'use client';
import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { readLang, setTranslateCookie } from '@/lib/lang';

/**
 * Language selector: English + Arabic, French, Spanish, Portuguese, Italian and Urdu.
 * The pages are translated in the browser by the Google Website Translator (free). Our own buttons replace
 * Google's toolbar: choosing a language stores the standard "googtrans" cookie and reloads the page.
 * Every language is shown as a button (no hidden dropdown), so visitors can find their language at a glance.
 */
export const LANGUAGES = [
  { code: 'en', label: 'English', short: 'EN', rtl: false },
  { code: 'ar', label: 'العربية', short: 'العربية', rtl: true },
  { code: 'es', label: 'Español', short: 'ES', rtl: false },
  { code: 'fr', label: 'Français', short: 'FR', rtl: false },
  { code: 'pt', label: 'Português', short: 'PT', rtl: false },
  { code: 'it', label: 'Italiano', short: 'IT', rtl: false },
  { code: 'ur', label: 'اردو', short: 'اردو', rtl: true },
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

function useLanguageChoice() {
  const [lang, setLang] = useState('en');
  useEffect(() => {
    const l = readLang();
    setLang(l);
    const meta = LANGUAGES.find((x) => x.code === l);
    document.documentElement.dir = meta?.rtl ? 'rtl' : 'ltr'; // Arabic and Urdu read right-to-left
    if (l !== 'en') loadTranslator();
  }, []);
  function choose(code: string) {
    if (code === lang) return;
    setTranslateCookie(code);
    window.location.reload();
  }
  return { lang, choose };
}

/** The row of language buttons: EN, العربية, ES, FR, PT, IT, اردو (the chosen one is highlighted in gold). */
export function LanguagePills({ className = '' }: { className?: string }) {
  const { lang, choose } = useLanguageChoice();
  return (
    <div dir="ltr" translate="no" role="group" aria-label="Choose your language" className={`notranslate flex flex-wrap items-center gap-1.5 ${className}`}>
      {LANGUAGES.map((l) => {
        const active = l.code === lang;
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => choose(l.code)}
            aria-pressed={active}
            aria-label={l.label}
            title={l.label}
            lang={l.code}
            className={`rounded-md border px-2.5 py-1 text-xs font-semibold leading-5 transition ${active ? 'border-gold-400 bg-gold-400/10 text-gold-300' : 'border-white/15 text-white/70 hover:border-gold-400/70 hover:text-gold-300'}`}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}

/** Slim bar above the site header, always visible, so every visitor sees the available languages straight away. */
export function LanguageBar() {
  return (
    <div className="notranslate border-b border-white/10 bg-navy-950" translate="no">
      <div className="container-x flex items-center justify-center gap-3 py-2 sm:justify-end">
        <Globe size={15} className="hidden text-gold-400 sm:block" aria-hidden />
        <LanguagePills />
      </div>
    </div>
  );
}
