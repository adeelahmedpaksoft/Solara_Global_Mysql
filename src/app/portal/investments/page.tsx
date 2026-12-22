'use client';
import { T } from '@/components/T';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader, StatCard } from '@/components/ui';
import { FileSignature } from 'lucide-react';

export interface InvestmentRow {
  id: string; reference: string; amount: number; currency: string; status: string; method: string | null;
  percentage: number | null; months: number | null; totalReturn: number | null; referralBonus?: number; totalPayout?: number | null;
  startDate: string | null; payoutDate: string | null; paidAt: string | null; createdAt: string; agreementId: string | null;
}

interface Bonus { id: string; amount: number; referredFirstName?: string | null; investmentId: string; payoutDate: string | null }

function Square({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-navy-100 bg-navy-50/50 p-4 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-400"><T>{label}</T></p>
      <p className="mt-2 font-serif text-2xl text-navy-900 sm:text-3xl">{value}</p>
    </div>
  );
}

export default function InvestmentSummary() {
  const { data, error, loading } = useApi<{ items: InvestmentRow[]; bonuses?: Bonus[] }>('/portal/investments');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load investments'} />;
  const paid = data.items.filter((i) => i.status === 'paid');
  const total = paid.reduce((s, i) => s + i.amount, 0);
  const cur = data.items[0]?.currency;

  return (
    <>
      <PageHeader title="Investment Summary" subtitle="Every investment made with this account." />
      <div className="mb-8 grid gap-5 sm:grid-cols-3">
        <StatCard label="Total invested" value={<Money v={total} currency={cur} />} />
        <StatCard label="Confirmed investments" value={paid.length} />
        <StatCard label="Average investment" value={paid.length ? <Money v={Math.round(total / paid.length)} currency={cur} /> : '—'} />
      </div>
      {data.items.length === 0 ? <Empty title="No investments yet" text="Your investments will appear here once you register one." cta={{ href: '/invest', label: 'Invest now' }} /> : (
        <div className="space-y-6">
          {data.items.map((i) => (
            <div key={i.id} className="space-y-4">
            <article className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">{i.reference}</p>
                <Badge>{i.status}</Badge>
              </div>
              {/* 4 horizontal squares */}
              <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Square label="Amount invested" value={<Money v={i.amount} currency={i.currency} />} />
                <Square label="Percentage" value={i.percentage === null ? '—' : `${i.percentage}%`} />
                <Square label="Months" value={i.months === null ? '—' : String(i.months)} />
                <Square label="Total return" value={i.totalReturn === null ? '—' : <Money v={i.totalReturn} currency={i.currency} />} />
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Square label="Starting date" value={i.startDate ? date(i.startDate) : '—'} />
                <Square label="Payout date" value={i.payoutDate ? date(i.payoutDate) : '—'} />
              </div>
              {i.status === 'pending' && <p className="mt-4 text-sm text-amber-700">Processing: your starting and payout dates are set once your payment is confirmed.</p>}
              {i.agreementId && <a href={`/api/files/document/${i.agreementId}`} className="btn btn-outline-dark btn-sm mt-5"><FileSignature size={14} /> Signed agreement</a>}
            </article>
              {(data.bonuses ?? []).filter((b) => b.investmentId === i.id).map((b) => (
                <article key={b.id} className="card ms-4 border-gold-300 sm:ms-10">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-navy-400"><T>Referral fee</T> · {i.reference}</p>
                    <Badge>credit</Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <Square label="Referral fee" value={<Money v={b.amount} currency={i.currency} />} />
                    <Square label="Payment date" value={b.payoutDate ? date(b.payoutDate) : '—'} />
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
