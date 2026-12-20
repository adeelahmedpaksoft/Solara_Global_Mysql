import type { Metadata } from 'next';
import { T } from '@/components/T';
import Link from 'next/link';
import { Check, Info } from 'lucide-react';
import { MinInvestment } from '@/components/MinInvestment';
import { PageHero } from '@/components/PageHero';
import { overview } from '@/content/site';

export const metadata: Metadata = { title: 'Investment Overview' };

export default function InvestmentPage() {
  return (
    <>
      <PageHero eyebrow="Investment" title={overview.title} lead={overview.lead} />
      <section className="bg-white py-20">
        <div className="container-x grid gap-14 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-lg leading-relaxed text-navy-600"><T>{overview.intro}</T></p>

            <h2 className="mt-12 font-serif text-4xl text-navy-900">{overview.highlightsTitle}</h2>
            <ul className="mt-5 space-y-3">
              {overview.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-navy-700"><Check size={18} className="mt-1 shrink-0 text-gold-600" /><T>{h}</T></li>
              ))}
            </ul>

            <h2 className="mt-12 font-serif text-4xl text-navy-900">{overview.paymentsTitle}</h2>
            <p className="mt-4 leading-relaxed text-navy-600">{overview.paymentsIntro}</p>
            <ul className="mt-4 space-y-3">
              {overview.payments.map((p) => (
                <li key={p} className="flex gap-3 text-navy-700"><Check size={18} className="mt-1 shrink-0 text-gold-600" /><T>{p}</T></li>
              ))}
            </ul>

            <p className="mt-12 font-serif text-3xl italic text-gold-700">{overview.closing}</p>

            <h2 className="mt-14 font-serif text-4xl text-navy-900">{overview.termsTitle}</h2>
            <dl className="mt-8 divide-y divide-navy-100 rounded-2xl border border-navy-100">
              <div className="grid gap-1 px-6 py-5 sm:grid-cols-[200px_1fr]">
                <dt className="text-sm font-semibold uppercase tracking-wide text-navy-400">Minimum investment</dt>
                <dd className="font-medium text-navy-900"><MinInvestment /></dd>
              </div>
              {overview.terms.map((t) => (
                <div key={t.label} className="grid gap-1 px-6 py-5 sm:grid-cols-[200px_1fr]">
                  <dt className="text-sm font-semibold uppercase tracking-wide text-navy-400">{t.label}</dt>
                  <dd className="text-navy-800"><T>{t.value}</T></dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 flex gap-3 rounded-xl bg-gold-50 p-3 text-xs leading-relaxed text-gold-800">
              <Info className="mt-0.5 shrink-0" size={14} /> {overview.riskNote}
            </p>
          </div>

          <aside className="rounded-3xl bg-hero p-8 text-white">
            <h2 className="font-serif text-3xl">How it works</h2>
            <ol className="mt-6 space-y-5">
              {overview.steps.map((s, i) => (
                <li key={s} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold-gradient text-sm font-bold text-navy-900">{i + 1}</span>
                  <span className="pt-1 text-white/85">{s}</span>
                </li>
              ))}
            </ol>
            <Link href="/invest" className="btn btn-gold mt-8 w-full">Invest Now</Link>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-white/60"><Check size={14} /> Takes about 3 minutes</p>
          </aside>
        </div>
      </section>
    </>
  );
}
