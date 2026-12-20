'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { dateTime } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader, StatCard } from '@/components/ui';

interface Stats {
  investors: number; totalRaised: number; paidCount: number; pendingCount: number;
  recent: { id: string; reference: string; name: string; amount: number; status: string; createdAt: string }[];
  messages: { id: string; name: string; email: string; subject?: string; message: string; createdAt: string }[];
}

export default function AdminOverview() {
  const { data, error, loading, reload } = useApi<Stats>('/admin/stats');
  const [delError, setDelError] = useState('');
  async function removeMessage(m: Stats['messages'][number]) {
    if (!confirm(`Delete the inquiry from ${m.name} (${m.email}) permanently? This cannot be undone.`)) return;
    try { await api(`/admin/messages/${m.id}`, { method: 'DELETE' }); setDelError(''); reload(); } catch (e) { setDelError(e instanceof Error ? e.message : 'Could not delete'); }
  }
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load stats'} />;
  return (
    <>
      <PageHeader title="Overview" subtitle="A snapshot of investors, payments and inquiries." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total raised" value={<Money v={data.totalRaised} />} />
        <StatCard label="Investors" value={data.investors} />
        <StatCard label="Paid investments" value={data.paidCount} />
        <StatCard label="Awaiting payment" value={data.pendingCount} />
      </div>
      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-4 font-serif text-2xl text-navy-900">Latest investments</h2>
          {data.recent.length === 0 ? <Empty title="No investments yet" /> : (
            <div className="table-wrap"><table className="table"><thead><tr><th>Reference</th><th>Investor</th><th>Amount</th><th>Status</th></tr></thead><tbody>
              {data.recent.map((r) => <tr key={r.id}><td className="font-mono text-xs">{r.reference}</td><td>{r.name}</td><td className="font-medium text-navy-900"><Money v={r.amount} /></td><td><Badge>{r.status}</Badge></td></tr>)}
            </tbody></table></div>
          )}
        </section>
        <section>
          <h2 className="mb-4 font-serif text-2xl text-navy-900">Latest inquiries</h2>
          {delError && <p className="mb-3 text-sm text-red-600">{delError}</p>}
          {data.messages.length === 0 ? <Empty title="No messages yet" /> : (
            <div className="space-y-3">
              {data.messages.map((m) => (
                <article key={m.id} className="card !p-5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-navy-400">{dateTime(m.createdAt)}</p>
                    <button type="button" onClick={() => removeMessage(m)} className="text-xs font-medium text-red-600 hover:underline">Delete</button>
                  </div>
                  <p className="mt-1 font-medium text-navy-900">{m.name} · <a className="text-gold-700" href={`mailto:${m.email}`}>{m.email}</a></p>
                  {m.subject && <p className="text-sm font-medium text-navy-700">{m.subject}</p>}
                  <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-navy-600">{m.message}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
