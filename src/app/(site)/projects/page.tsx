import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/PageHero';
import { ProjectGallery } from '@/components/ProjectGallery';
import { projectsIntro, pastProjects } from '@/content/projects';

export const metadata: Metadata = { title: 'Our Portfolio' };

export default function ProjectsPage() {
  return (
    <>
      <PageHero eyebrow="Our Portfolio" title={projectsIntro.title} lead={projectsIntro.lead} image="/projects/apt-02.jpg" imageAlt="Completed multi-family residential building" />

      <section className="bg-white py-16">
        <div className="container-x">
          <nav aria-label="Project groups" className="flex flex-wrap gap-3">
            {pastProjects.map((p) => (
              <a key={p.id} href={`#${p.id}`} className="rounded-full border border-navy-100 px-5 py-2 text-sm font-medium text-navy-700 transition hover:border-gold-400 hover:text-gold-700">{p.name}</a>
            ))}
          </nav>
        </div>
      </section>

      {pastProjects.map((p, idx) => (
        <section key={p.id} id={p.id} className={`scroll-mt-28 py-20 ${idx % 2 === 0 ? 'bg-sky-fade' : 'bg-white'}`}>
          <div className="container-x">
            <div className="mb-10 grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-end">
              <div>
                <div className="mb-5 h-0.5 w-12 bg-gold-gradient" />
                <span className="eyebrow">{p.tag}</span>
                <h2 className="h-display">{p.name}</h2>
              </div>
              <p className="max-w-2xl leading-relaxed text-navy-600">{p.text}</p>
            </div>
            <ProjectGallery photos={p.photos} />
          </div>
        </section>
      ))}

      <section className="bg-hero py-20 text-white">
        <div className="container-x flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-4xl font-light leading-tight sm:text-5xl">Want to know more about our work?</h2>
            <p className="mt-4 text-white/75">Our team is happy to answer your questions about our projects and how our investment plans work.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Link href="/contact" className="btn btn-gold">Contact us <ArrowRight size={16} /></Link>
            <Link href="/investment" className="btn btn-outline">Investment overview</Link>
          </div>
        </div>
      </section>
    </>
  );
}
