'use client';
import { useLang } from '@/lib/lang';
import { AGREEMENTS } from '@/content/agreement';

/**
 * Standard Investment Agreement in the visitor's language (7 languages). Notranslate so the approved wording is kept.
 * "Print / save as PDF" uses the browser's print dialog (the page has a clean print layout).
 */
const PRINT_LABEL: Record<string, string> = {
  en: 'Print / save as PDF', ar: 'طباعة / حفظ بصيغة PDF', ur: 'پرنٹ / PDF محفوظ کریں',
  fr: 'Imprimer / enregistrer en PDF', es: 'Imprimir / guardar como PDF', pt: 'Imprimir / guardar em PDF', it: 'Stampa / salva come PDF',
};
const RISK_LINK: Record<string, string> = {
  en: 'Read the General Investment Risk Disclosure', ar: 'اقرأ بيان الشفافية الاستثمارية', ur: 'سرمایہ کاری کے خطرات سے متعلق عمومی معلومات پڑھیں',
  fr: 'Lire la déclaration générale sur les risques', es: 'Leer la declaración general sobre los riesgos', pt: 'Ler a declaração geral sobre os riscos', it: 'Leggi l’informativa generale sui rischi',
};

const AGE_LINK: Record<string, string> = {
  en: 'Read the Age and Authority Acknowledgment Clause', ar: 'اقرأ بند الإقرار بالسن والصلاحية', ur: 'عمر اور اختیار کے اقرار کی شق پڑھیں',
  fr: 'Lire la clause de reconnaissance de l’âge et du pouvoir', es: 'Leer la cláusula de reconocimiento de edad y autoridad', pt: 'Ler a cláusula de reconhecimento de idade e autoridade', it: 'Leggi la clausola di riconoscimento di età e autorità',
};

export function InvestmentAgreement() {
  const lang = useLang();
  const d = AGREEMENTS[lang] ?? AGREEMENTS.en;
  const l = AGREEMENTS[lang] ? lang : 'en';
  return (
    <div dir={d.dir} lang={l} translate="no" className="notranslate mx-auto max-w-3xl text-navy-700 print:max-w-none">
      <div className="rounded-xl border border-gold-500/40 bg-navy-50 p-6 text-center">
        <img src="/logo-ring.svg" alt="" aria-hidden className="mx-auto mb-3 h-14 w-auto" />
        <h2 className="font-serif text-3xl text-navy-900">{d.title}</h2>
        <p className="mt-2 text-sm font-semibold uppercase tracking-wide text-navy-700">{d.sub}</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm print:hidden">
        <button type="button" onClick={() => window.print()} className="btn btn-outline-dark btn-sm">{PRINT_LABEL[l]}</button>
        <span className="flex flex-wrap gap-x-5 gap-y-1">
          <a href="/legal/age-authority" className="font-medium text-gold-700 underline">{AGE_LINK[l]}</a>
          <a href="/legal/risk" className="font-medium text-gold-700 underline">{RISK_LINK[l]}</a>
        </span>
      </div>
      <p className="mt-6 leading-relaxed">{d.intro}</p>
      <h3 className="mt-8 font-serif text-xl text-navy-900">{d.recTitle}</h3>
      <p className="mt-2 leading-relaxed">{d.rec}</p>
      {d.articles.map((art) => (
        <div key={art.title}>
          <h3 className="mt-10 border-b border-gold-500/40 pb-2 font-serif text-xl uppercase tracking-wide text-navy-900">{art.title}</h3>
          {art.sections.map((s) => (
            <section key={s.n} className="mt-5">
              <h4 className="font-semibold text-navy-900">{s.n}. {s.title}</h4>
              <p className="mt-1.5 leading-relaxed">{s.text}</p>
            </section>
          ))}
        </div>
      ))}
      <h3 className="mt-12 border-b border-gold-500/40 pb-2 font-serif text-xl uppercase tracking-wide text-navy-900">{d.schTitle}</h3>
      <div className="mt-4 overflow-hidden rounded-xl border border-navy-100">
        <table className="w-full text-sm">
          <tbody>
            {d.rows.map(([k, v]) => (
              <tr key={k} className="border-b border-navy-100 last:border-0 align-top">
                <th scope="row" className="w-2/5 bg-gold-50/60 px-4 py-3 text-start font-semibold text-navy-900">{k}</th>
                <td className="px-4 py-3">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="mt-10 font-serif text-xl uppercase tracking-wide text-navy-900">{d.exTitle}</h3>
      {d.ex.map((p, i) => <p key={i} className="mt-2 leading-relaxed">{p}</p>)}
      <p className="mt-6 font-semibold text-navy-900">{d.investor}</p>
      <div className="mt-8 w-72 max-w-full border-t border-navy-400 pt-1 text-xs text-navy-500">{d.sig}</div>
    </div>
  );
}
