'use client';
import { useApi } from '@/lib/use-api';
import { date, methodLabel } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';
import type { InvestmentRow } from '../investments/page';

export default function PaymentHistory() {
  const { data, error, loading } = useApi<{ items: InvestmentRow[]; bonuses?: { id: string; amount: number; creditedAt: string | null; referredFirstName: string; payoutReference: string | null }[] }>('/portal/investments');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load payments'} />;
  return (
    <>
      <PageHeader title="Payment History" subtitle="All payments made from this account." />
      {data.items.length === 0 ? <Empty title="No payments yet" /> : (
        <div className="table-wrap">
          <table className="table min-w-[720px]">
            <thead><tr><th>Date</th><th>Reference</th><th>Method</th><th>Amount</th><th>Plan</th><th>Status</th></tr></thead>
            <tbody>
              {data.items.map((i) => (
                <tr key={i.id}>
                  <td>{date(i.paidAt ?? i.createdAt)}</td>
                  <td className="font-mono text-xs">{i.reference}</td>
                  <td>{methodLabel(i.method)}</td>
                  <td className="font-medium text-navy-900"><Money v={i.amount} currency={i.currency} /></td>
                  <td>{i.months ? `${i.months} months · ${i.percentage}%` : '—'}</td>
                  <td><Badge>{i.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(data.bonuses?.length ?? 0) > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-serif text-2xl text-navy-900">Referral bonuses credited to your account</h2>
          <div className="table-wrap">
            <table className="table min-w-[560px]">
              <thead><tr><th>Date</th><th>Referral bonus</th><th>For referring</th><th>Added to payout of</th></tr></thead>
              <tbody>
                {data.bonuses!.map((b) => (
                  <tr key={b.id}>
                    <td>{b.creditedAt ? date(b.creditedAt) : '—'}</td>
                    <td className="font-medium text-emerald-700">+ <Money v={b.amount} currency={data.items[0]?.currency} /></td>
                    <td>{b.referredFirstName}</td>
                    <td className="font-mono text-xs">{b.payoutReference ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-navy-400">Credited bonuses are added to your final payout as a separate line.</p>
        </>
      )}
    </>
  );
}
