'use client';
import { useApi } from '@/lib/use-api';
import { date, methodLabel } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';
import type { InvestmentRow } from '../investments/page';

export default function PaymentHistory() {
  const { data, error, loading } = useApi<{ items: InvestmentRow[] }>('/portal/investments');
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
    </>
  );
}
