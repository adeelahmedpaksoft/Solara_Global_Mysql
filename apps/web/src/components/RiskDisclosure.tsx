'use client';
import { useLang } from '@/lib/lang';
import { RISK_DOCS, PART_STARTS } from '@/content/risk';

/**
 * Full risk disclosure. Shown in the visitor's chosen language (7 languages).
 * Marked notranslate so Google Translate does not change the approved legal wording.
 */
export function RiskDisclosure() {
  const lang = useLang();
  const d = RISK_DOCS[lang] ?? RISK_DOCS.en;
  return (
    <div dir={d.dir} lang={lang} translate="no" className="notranslate mx-auto max-w-3xl text-navy-700">
      <div className="rounded-xl border border-gold-500/40 bg-navy-50 p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-navy-900">{d.company}</p>
        <h2 className="mt-1 font-serif text-2xl text-navy-900">{d.title}</h2>
        <p className="mt-3 font-medium text-navy-900">{d.lead}</p>
      </div>
      <div className="mt-6 space-y-4 leading-relaxed">
        {d.intro.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {d.titles.map((title, i) => {
        const n = i + 1;
        const partIdx = PART_STARTS.indexOf(n as (typeof PART_STARTS)[number]);
        return (
          <div key={n}>
            {partIdx >= 0 && (
              <h3 className="mt-10 border-b border-navy-100 pb-2 font-serif text-xl text-navy-900">{d.parts[partIdx]}</h3>
            )}
            <section className="mt-5">
              <h4 className="font-semibold text-navy-900">
                {n}. {title}
              </h4>
              {d.texts[i].split('\n\n').map((p, j) => (
                <p key={j} className="mt-2 leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          </div>
        );
      })}
      <div className="mt-10 rounded-xl border border-navy-200 bg-white p-6">
        <h3 className="font-serif text-xl text-navy-900">{d.ackTitle}</h3>
        <p className="mt-2 leading-relaxed">{d.ack}</p>
      </div>
    </div>
  );
}
