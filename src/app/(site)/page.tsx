import Link from 'next/link';
import { T, PillarTitle } from '@/components/T';
import { ArrowRight, ChartColumn, DollarSign, FileSignature, Globe, LayoutDashboard, Lock, Mail, Plus, ShieldCheck, FileText, Megaphone, Quote } from 'lucide-react';
import { GrowIllustration, InvestIllustration, TrackIllustration } from '@/components/Illustrations';
import { hero, pillars, plan, portalTeaser, statement, why } from '@/content/site';
import { testimonials, testimonialsIntro } from '@/content/testimonials';

const whyIcons = [Globe, ChartColumn, ShieldCheck, LayoutDashboard, FileSignature, Mail];
const teaserIcons = [Megaphone, FileText, DollarSign];
const illustrations = [InvestIllustration, TrackIllustration, GrowIllustration];

export default function HomePage() {
  return (
    <>
      {/* ───────── HERO ───────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 to-navy-700 text-white rtl:bg-gradient-to-bl">
        {/* Photo: right 60% on desktop (left side in Arabic/Urdu, so it never sits behind the right-to-left text; fades into the navy), full-bleed and dimmed on mobile */}
        <div
          aria-hidden
          className="absolute inset-0 bg-cover bg-[position:70%_30%] opacity-35 lg:left-auto lg:right-0 lg:w-[62%] lg:bg-center lg:opacity-100 lg:[mask-image:linear-gradient(90deg,transparent_0,#000_38%)] rtl:lg:left-0 rtl:lg:right-auto rtl:lg:[mask-image:linear-gradient(270deg,transparent_0,#000_38%)]"
          style={{ backgroundImage: `url(${hero.image})` }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-navy-950/90 to-transparent" />
        <div className="container-x relative flex min-h-[86vh] items-center py-20">
          <div className="max-w-xl animate-fade-up">
            <span className="eyebrow !text-gold-400">{hero.eyebrow}</span>
            <h1 className="font-serif text-5xl font-medium leading-[1.04] sm:text-6xl xl:text-7xl">
              {hero.title}
              <br />
              <em className="bg-gold-gradient bg-clip-text italic text-transparent">{hero.accent}</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg font-light leading-relaxed text-white/80"><T>{hero.subtitle}</T></p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href="/invest" className="btn btn-gold px-8 py-3.5 text-base">
                Invest Now <ArrowRight size={18} />
              </Link>
              <Link href="/investment" className="btn btn-outline px-8 py-3.5 text-base">
                Investment overview
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/70">
              <li className="flex items-center gap-2"><Lock size={15} className="text-gold-400" /> <T id="hero.securePayments">Secure payments</T></li>
              <li className="flex items-center gap-2"><LayoutDashboard size={15} className="text-gold-400" /> Private investor portal</li>
              <li className="flex items-center gap-2"><FileSignature size={15} className="text-gold-400" /> <T>Signed agreement included</T></li>
            </ul>
          </div>
        </div>
      </section>

      {/* ───────── STATEMENT ───────── */}
      <section className="bg-white py-24">
        <div className="container-x text-center">
          <img src="/logo-ring.svg" alt="" aria-hidden className="mx-auto mb-10 h-20 w-auto" />
          <p className="mx-auto max-w-4xl font-serif text-3xl font-light leading-snug text-navy-800 sm:text-4xl md:text-[2.7rem]">
            <T>{statement.before}</T>
            <span className="text-gold-600"><T>{statement.highlight}</T></span>
            <T>{statement.after}</T>
          </p>
        </div>
      </section>

      {/* ───────── 3-STEP PLAN ───────── */}
      <section className="bg-sky-fade py-24">
        <div className="container-x">
          <h2 className="h-display max-w-xl"><T>{plan.title}</T></h2>
          <p className="prose-lead mt-5 max-w-xl"><T>{plan.intro}</T></p>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {plan.steps.map((s, i) => {
              const Art = illustrations[i];
              return (
                <div key={s.title} className="relative">
                  <div className="aspect-[9/7] w-full"><Art /></div>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.25em] text-gold-600">Step {i + 1}</p>
                  <h3 className="mt-2 font-serif text-3xl font-medium text-navy-900"><T>{s.title}</T></h3>
                  <p className="mt-3 leading-relaxed text-navy-600"><T>{s.text}</T></p>
                  {i < 2 && <ArrowRight className="absolute -right-8 top-[30%] hidden text-gold-500 md:block" size={28} />}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── PILLARS (dark) ───────── */}
      <section className="bg-hero py-24 text-white">
        <div className="container-x">
          <h2 className="max-w-3xl font-serif text-4xl font-light leading-tight sm:text-5xl">
            {pillars.title.split(pillars.highlight)[0]}
            <span className="font-medium text-gold-400">{pillars.highlight}</span>
          </h2>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {pillars.items.map((p) => (
              <details key={p.name} className="group rounded-2xl border border-white/10 bg-white/[0.03] p-7 transition open:bg-white/[0.07]">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-3xl">
                      <PillarTitle name={p.name} color={p.color} />
                    </p>
                    <p className="mt-3 text-sm font-semibold uppercase tracking-widest"><T>{p.tag}</T></p>
                    <p className="mt-2 text-white/70"><T>{p.line}</T></p>
                  </div>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition group-open:rotate-45 ${p.ring}`}>
                    <Plus size={18} />
                  </span>
                </summary>
                <p className="mt-5 border-t border-white/10 pt-5 leading-relaxed text-white/75"><T>{p.detail}</T></p>
              </details>
            ))}
          </div>
          <div className="mt-12">
            <Link href="/invest" className="btn btn-gold">Start investing <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* ───────── WHY ───────── */}
      <section className="relative overflow-hidden bg-sky-fade py-24">
        <img src="/logo-ring.svg" alt="" aria-hidden className="pointer-events-none absolute -right-40 top-10 w-[720px] max-w-none opacity-[0.07]" />
        <div className="container-x relative">
          <h2 className="h-display">{why.title}</h2>
          <p className="mt-3 font-serif text-2xl italic text-gold-600"><T>{why.subtitle}</T></p>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {why.items.map((w, i) => {
              const Icon = whyIcons[i];
              return (
                <div key={w.title} className="card transition hover:-translate-y-1">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy-800 text-gold-400"><Icon size={22} /></span>
                  <h3 className="mt-5 font-serif text-2xl text-navy-900"><T id={w.title === 'Secure payments' ? 'why.securePayments' : undefined}>{w.title}</T></h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy-600"><T>{w.text}</T></p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── PORTAL TEASER ───────── */}
      <section className="bg-white py-24">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="h-display"><T>{portalTeaser.title}</T></h2>
              <p className="prose-lead mt-3"><T>{portalTeaser.subtitle}</T></p>
            </div>
            <Link href="/login" className="inline-flex items-center gap-1 font-medium text-navy-800 hover:text-gold-700">
              Investor login <ArrowRight size={16} />
            </Link>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {portalTeaser.items.map((t, i) => {
              const Icon = teaserIcons[i];
              return (
                <div key={t.title} className="rounded-2xl border border-navy-100 bg-navy-50/50 p-7">
                  <Icon className="text-gold-600" />
                  <h3 className="mt-4 font-serif text-2xl text-navy-900"><T>{t.title}</T></h3>
                  <p className="mt-2 text-sm text-navy-600"><T>{t.text}</T></p>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-navy-400"><Lock size={12} /> <T>Investors only</T></p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── TESTIMONIALS ───────── */}
      <section className="bg-sky-fade py-24">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-600">{testimonialsIntro.eyebrow}</p>
            <h2 className="h-display mt-3">{testimonialsIntro.title}</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.name} className="flex flex-col rounded-2xl border border-navy-100 bg-white p-7 shadow-sm">
                <Quote className="text-gold-500" size={28} />
                <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-navy-700">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 border-t border-navy-100 pt-4 text-sm font-semibold text-navy-900">{t.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── CTA ───────── */}
      <section className="bg-hero py-20 text-center text-white">
        <div className="container-x">
          <h2 className="mx-auto max-w-3xl font-serif text-4xl font-light sm:text-5xl">Ready to become part of <span className="font-medium text-gold-400">Solara Global</span>?</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/70">It takes only a few minutes. Your private portal is created as soon as you register.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/invest" className="btn btn-gold px-8 py-3.5 text-base">Invest Now</Link>
            <Link href="/contact" className="btn btn-outline px-8 py-3.5 text-base">Talk to our team</Link>
          </div>
        </div>
      </section>
    </>
  );
}
