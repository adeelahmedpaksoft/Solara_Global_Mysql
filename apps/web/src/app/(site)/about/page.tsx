import type { Metadata } from 'next';
import { T } from '@/components/T';
import Link from 'next/link';
import { PageHero } from '@/components/PageHero';
import { about } from '@/content/site';

export const metadata: Metadata = { title: 'Project Solara' };

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="Project" title={about.title} lead={about.lead} image="/hero/solara-project.jpg" imageAlt="Solara Global real estate investments" />
      <section className="bg-white py-20">
        <div className="container-x grid gap-12 md:grid-cols-3">
          {about.sections.map((s) => (
            <div key={s.title}>
              <div className="mb-5 h-0.5 w-12 bg-gold-gradient" />
              <h2 className="font-serif text-3xl text-navy-900">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-navy-600"><T>{s.text}</T></p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-sky-fade py-20">
        <div className="container-x">
          <h2 className="h-display">Our values</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {about.values.map((v, i) => (
              <div key={v.title} className="card">
                <p className="font-serif text-5xl text-gold-500">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-3 font-serif text-2xl text-navy-900">{v.title}</h3>
                <p className="mt-2 text-sm text-navy-600">{v.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-12"><Link href="/invest" className="btn btn-gold">Invest Now</Link></div>
        </div>
      </section>
    </>
  );
}
