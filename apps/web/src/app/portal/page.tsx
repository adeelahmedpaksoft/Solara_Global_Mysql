'use client';
import { T } from '@/components/T';
import Link from 'next/link';
import { ArrowRight, FileText } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { date, money } from '@/lib/format';
import { Money } from '@/components/Money';
import { useApi } from '@/lib/use-api';
import { Empty, ErrorBox, Loading, PageHeader, StatCard } from '@/components/ui';

interface Summary {
  totalInvested: number; processingAmount?: number; investmentCount: number; pendingCount: number; lastPaymentAt: string | null; currency: string;
  latestUpdates: { id: string; title: string; body: string; createdAt: string }[];
  latestReport: { id: string; title: string; period: string | null } | null;
}

export default function PortalHome() {
  const { user } = useAuth();
  const { data, error, loading } = useApi<Summary>('/portal/summary');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load your dashboard'} />;

  return (
    <>
      <PageHeader title={`Welcome, ${user?.name.split(' ')[0]}`} subtitle={user?.investorId ? `Client ID: ${user.investorId}` : 'Here is where your investment stands today.'} action={<Link href="/invest" className="btn btn-gold btn-sm">Invest more</Link>} />
      {user && !user.repayment && (
        <div className="mb-6 rounded-xl border border-gold-500/50 bg-gold-50 px-4 py-3 text-sm text-navy-800">
          Please tell us how you want to be paid when your plan ends. <Link href="/portal/account" className="font-semibold text-gold-700 underline">Choose your repayment method</Link>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total invested" value={<Money v={data.totalInvested} currency={data.currency} />} />
        <StatCard label="Investments" value={data.investmentCount} hint={data.pendingCount ? `${data.pendingCount} processing, awaiting payment confirmation${data.processingAmount ? ` (${money(data.processingAmount, data.currency)})` : ''}` : undefined} />
        <StatCard label="Last payment" value={<span className="text-3xl">{date(data.lastPaymentAt)}</span>} />
        <StatCard label="Latest report" value={<span className="text-2xl">{data.latestReport?.period ?? '—'}</span>} hint={data.latestReport?.title} />
      </div>

      <div className="mt-10 grid gap-8 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-2xl text-navy-900">Latest project updates</h2>
            <Link href="/portal/updates" className="inline-flex items-center gap-1 text-sm font-medium text-gold-700">All updates <ArrowRight size={14} /></Link>
          </div>
          {data.latestUpdates.length === 0 ? <Empty title="No updates yet" text="Private project news will appear here." /> : (
            <div className="space-y-4">
              {data.latestUpdates.map((u) => (
                <article key={u.id} className="card">
                  <p className="text-xs text-navy-400">{date(u.createdAt)}</p>
                  <h3 className="mt-1 font-serif text-2xl text-navy-900">{u.title}</h3>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm text-navy-600">{u.body}</p>
                </article>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="mb-4 font-serif text-2xl text-navy-900">Quick links</h2>
          <div className="space-y-3">
            {[
              { href: '/portal/reports', label: 'Quarterly reports' },
              { href: '/portal/documents', label: 'Documents' },
              { href: '/portal/agreements', label: 'My signed agreements' },
              { href: '/portal/referrals', label: '$30 Referral Program' },
              { href: '/portal/payments', label: 'Payment history' },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="card flex items-center justify-between !p-4 transition hover:border-gold-400">
                <span className="flex items-center gap-3 font-medium text-navy-800"><FileText size={18} className="text-gold-600" /> <T>{l.label}</T></span>
                <ArrowRight size={16} className="text-navy-300" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
