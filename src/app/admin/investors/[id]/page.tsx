'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useApi } from '@/lib/use-api';
import { date, methodLabel } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, ErrorBox, Loading, PageHeader } from '@/components/ui';
import type { InvestmentRow } from '@/app/portal/investments/page';

interface Detail {
  investor: { id: string; investorId: string | null; name: string; email: string; phone: string | null; country: string | null; address: string | null; status: string; hasPassword: boolean; lastLoginAt: string | null; createdAt: string; referralCode: string | null; repayment: { method: string; details: string } | null };
  totalInvested: number;
  investments: InvestmentRow[];
  bonuses?: { id: string; amount: number; creditedAt: string | null; referredFirstName: string; payoutReference: string | null }[];
}

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="rounded-xl bg-navy-50/60 p-4"><dt className="text-[11px] font-semibold uppercase tracking-wider text-navy-400">{k}</dt><dd className="mt-1 font-serif text-2xl text-navy-900">{v}</dd></div>
);

export default function InvestorDetails() {
  const { id } = useParams<{ id: string }>();
  const { data, error, loading } = useApi<Detail>(`/admin/investors/${id}`);
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load this investor'} />;
  const v = data.investor;
  return (
    <>
      <Link href="/admin/investors" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-gold-700"><ArrowLeft size={14} /> All investors</Link>
      <PageHeader title={v.name} subtitle={`${v.investorId ?? 'No ID yet'} · ${v.email}`} action={<Badge>{v.status}</Badge>} />
      <div className="card grid gap-4 text-sm text-navy-700 sm:grid-cols-2 lg:grid-cols-3">
        <p><span className="text-navy-400">Phone:</span> {v.phone ?? '—'}</p>
        <p><span className="text-navy-400">Country:</span> {v.country ?? '—'}</p>
        <p><span className="text-navy-400">Joined:</span> {date(v.createdAt)}</p>
        <p className="sm:col-span-2"><span className="text-navy-400">Address:</span> {v.address ?? '—'}</p>
        <p><span className="text-navy-400">Last login:</span> {v.hasPassword ? date(v.lastLoginAt) : 'Password not set'}</p>
        <p className="sm:col-span-2"><span className="text-navy-400">Repayment method:</span> {v.repayment ? <><strong>{v.repayment.method}</strong> <span className="whitespace-pre-wrap break-all">— {v.repayment.details}</span></> : <span className="text-amber-600">Not chosen yet</span>}</p>
        <p><span className="text-navy-400">Referral code:</span> <span className="font-mono">{v.referralCode ?? '—'}</span></p>
        <p><span className="text-navy-400">Total invested (confirmed):</span> <strong><Money v={data.totalInvested} /></strong></p>
      </div>
      <h2 className="mb-4 mt-10 font-serif text-2xl text-navy-900">Investments</h2>
      {data.investments.length === 0 ? <p className="text-navy-500">No investments yet.</p> : (
        <div className="space-y-6">
          {data.investments.map((i) => (
            <article key={i.id} className="card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">{i.reference} · {methodLabel(i.method)}</p>
                <Badge>{i.status}</Badge>
              </div>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Row k="Investor amount" v={<Money v={i.amount} currency={i.currency} />} />
                <Row k="Percentage" v={i.percentage === null ? '—' : `${i.percentage}%`} />
                <Row k="Months" v={i.months ?? '—'} />
                <Row k="Total return" v={i.totalReturn === null ? '—' : <Money v={i.totalReturn} currency={i.currency} />} />
                <Row k="Payout date" v={date(i.payoutDate)} />
                <Row k="Starting date" v={date(i.startDate)} />
              </dl>
            </article>
          ))}
        </div>
      )}
      {(data.bonuses?.length ?? 0) > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-serif text-2xl text-navy-900">Referral bonuses credited to this account</h2>
          <div className="table-wrap">
            <table className="table min-w-[560px]">
              <thead><tr><th>Date</th><th>Referral bonus</th><th>For referring</th><th>Added to payout of</th></tr></thead>
              <tbody>
                {data.bonuses!.map((b) => (
                  <tr key={b.id}>
                    <td>{b.creditedAt ? date(b.creditedAt) : '—'}</td>
                    <td className="font-medium text-emerald-700">+ <Money v={b.amount} currency={data.investments[0]?.currency} /></td>
                    <td>{b.referredFirstName}</td>
                    <td className="font-mono text-xs">{b.payoutReference ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-navy-400">Credited bonuses are added to the investor&apos;s final payout as a separate line.</p>
        </>
      )}
    </>
  );
}
