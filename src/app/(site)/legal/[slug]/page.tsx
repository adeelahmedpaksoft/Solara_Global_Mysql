import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHero } from '@/components/PageHero';
import { legalPages } from '@/content/site';
import { RiskDisclosure } from '@/components/RiskDisclosure';
import { InvestmentAgreement } from '@/components/InvestmentAgreement';
import { AgeAuthorityClause } from '@/components/AgeAuthorityClause';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(legalPages).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: legalPages[slug]?.title ?? 'Legal' };
}

export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  const page = legalPages[slug];
  if (!page) notFound();
  return (
    <>
      <PageHero eyebrow="Legal" title={page.title} />
      <section className="bg-white py-16">
        {slug === 'risk' || slug === 'agreement' || slug === 'age-authority' ? (
          <div className="container-x">
            {slug === 'risk' ? <RiskDisclosure /> : slug === 'agreement' ? <InvestmentAgreement /> : <AgeAuthorityClause />}
          </div>
        ) : (
          <div className="container-x max-w-3xl space-y-5 leading-relaxed text-navy-700">
            {page.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
