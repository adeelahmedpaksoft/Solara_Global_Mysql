'use client';
import { useLang } from '@/lib/lang';
import { AGE_CLAUSE_DOCS } from '@/content/ageclause';

const AGREEMENT_LINK: Record<string, string> = {
  en: 'Read the Investment Agreement', ar: 'اقرأ اتفاقية الاستثمار', ur: 'سرمایہ کاری کا معاہدہ پڑھیں',
  fr: 'Lire le contrat d’investissement', es: 'Leer el contrato de inversión', pt: 'Ler o contrato de investimento', it: 'Leggi il contratto di investimento',
};

/**
 * Age and Authority Acknowledgment Clause, shown in the visitor's chosen language (7 languages).
 * Marked notranslate so Google Translate does not change the legal wording.
 */
export function AgeAuthorityClause() {
  const lang = useLang();
  const d = AGE_CLAUSE_DOCS[lang] ?? AGE_CLAUSE_DOCS.en;
  const l = AGE_CLAUSE_DOCS[lang] ? lang : 'en';
  return (
    <div dir={d.dir} lang={l} translate="no" className="notranslate mx-auto max-w-3xl text-navy-700">
      <div className="rounded-xl border border-gold-500/40 bg-navy-50 p-6 text-center">
        <img src="/logo-ring.svg" alt="" aria-hidden className="mx-auto mb-3 h-14 w-auto" />
        <h2 className="font-serif text-3xl text-navy-900">{d.title}</h2>
      </div>
      <div className="mt-6 space-y-4 leading-relaxed">
        {d.paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <p className="mt-8 text-sm"><a href="/legal/agreement" className="font-medium text-gold-700 underline">{AGREEMENT_LINK[l]}</a></p>
    </div>
  );
}
