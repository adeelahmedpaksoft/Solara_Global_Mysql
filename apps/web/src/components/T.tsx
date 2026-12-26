'use client';
import { AR, AR_PILLAR } from '@/content/ar';
import { UR } from '@/content/ur';
import { ES, ES_PILLAR } from '@/content/es';
import { useLang } from '@/lib/lang';

/**
 * Shows the client's exact Arabic wording when Arabic is selected (content/ar.ts), the Urdu wording when Urdu is selected (content/ur.ts), or the Spanish wording when Spanish is selected (content/es.ts); otherwise the normal
 * English text, which the Google translator handles. The Arabic is marked notranslate so Google leaves it alone.
 *
 *   <T>Some English text</T>              looks the text itself up
 *   <T id="summary.plan">Plan</T>         looks the id up (used when one English text needs two Arabic versions)
 *
 * It always renders a <span>, so React can swap the text safely even after Google has touched the page.
 */
export function T({ children, id }: { children: string; id?: string }) {
  const lang = useLang();
  const ar = lang === 'ar' ? AR[id ?? children] : lang === 'ur' ? UR[id ?? children] : lang === 'es' ? ES[id ?? children] : undefined;
  return (
    <span {...(ar ? { translate: 'no' as const, className: 'notranslate' } : {})}>{ar ?? children}</span>
  );
}

/** "Solara Portal" style card title (the second word is coloured). */
export function PillarTitle({ name, color }: { name: string; color: string }) {
  const lang = useLang();
  const ar = lang === 'ar' ? AR_PILLAR[name] : lang === 'es' ? ES_PILLAR[name] : undefined;
  if (ar)
    return (
      <span translate="no" className="notranslate">
        <span className={color}>{ar[0]}</span>
        {ar[1] ? ` ${ar[1]}` : ''}
      </span>
    );
  return (
    <>
      Solara <span className={color}>{name}</span>
    </>
  );
}
