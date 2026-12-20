import type { Metadata } from 'next';
import { T } from '@/components/T';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageHero } from '@/components/PageHero';
import { faqs } from '@/content/site';

export const metadata: Metadata = { title: 'FAQ' };

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" lead="Quick answers about investing, payments and your investor portal." />
      <section className="bg-white py-20">
        <div className="container-x max-w-3xl">
          <div className="divide-y divide-navy-100 rounded-2xl border border-navy-100">
            {faqs.map((f) => (
              <details key={f.q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-2xl text-navy-900">
                  {f.q}
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold-500 text-gold-600 transition group-open:rotate-45"><Plus size={16} /></span>
                </summary>
                <p className="mt-4 max-w-2xl leading-relaxed text-navy-600">{f.a}</p>
                {f.list && (
                  <ul className="mt-3 max-w-2xl list-disc space-y-1.5 pl-6 text-navy-600">
                    {f.list.map((l) => <li key={l}><T>{l}</T></li>)}
                  </ul>
                )}
              </details>
            ))}
          </div>
          <p className="mt-10 text-center text-navy-600">
            Still have a question? <Link href="/contact" className="font-semibold text-gold-700 underline">Contact us</Link>
          </p>
        </div>
      </section>
    </>
  );
}
