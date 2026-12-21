'use client';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

interface Row {
  id: string; reference: string; referredName: string; referredEmail: string; amount: number; currency: string; status: string;
  createdAt: string; paidAt: string | null; bonusPaidAt: string | null; bonusPaidBy: string | null; bonusMethod?: string | null;
  referrer: { id: string; investorId: string | null; name: string; email: string; code: string | null; repayment: { method: string; details: string } | null } | null;
}
type View = 'due' | 'waiting' | 'paid' | 'all';

/** Who brought in whom, and which $30 bonuses are still to be paid. */
export default function Referrals() {
  const { data, error, loading, reload } = useApi<{ bonus: number; items: Row[] }>('/admin/referrals');
  const [view, setView] = useState<View>('due');
  const [err, setErr] = useState('');
  const [method, setMethod] = useState<'account' | 'zelle' | 'crypto' | 'other'>('account');

  const bonus = data?.bonus ?? 30;
  const isDue = (r: Row) => r.status === 'paid' && !r.bonusPaidAt;
  const groups = useMemo(() => {
    const rows = (data?.items ?? []).filter((r) => (view === 'due' ? isDue(r) : view === 'waiting' ? r.status !== 'paid' : view === 'paid' ? !!r.bonusPaidAt : true));
    const map = new Map<string, { referrer: Row['referrer']; rows: Row[] }>();
    for (const r of rows) {
      const k = r.referrer?.id ?? 'unknown';
      if (!map.has(k)) map.set(k, { referrer: r.referrer, rows: [] });
      map.get(k)!.rows.push(r);
    }
    return Array.from(map.values());
  }, [data, view]);
  const dueCount = (data?.items ?? []).filter(isDue).length;

  async function mark(ids: Row[], undo = false) {
    const what = ids.length === 1 ? `the $${bonus} bonus for ${ids[0].referredName}` : `${ids.length} bonuses ($${bonus * ids.length})`;
    const how = method === 'account' ? 'credited to their account (the $30 is added as a separate line to their next payout)' : method === 'zelle' ? 'sent by Zelle' : method === 'crypto' ? 'sent by crypto' : 'paid';
    if (!undo && !confirm(`Mark ${what} as ${how} for ${ids[0].referrer?.name ?? 'the referrer'}? Do this only after it has really been done.`)) return;
    setErr('');
    try { for (const r of ids) await api(`/admin/referrals/${r.id}/mark-paid`, { method: 'POST', body: { undo, method } }); reload(); } catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); reload(); }
  }

  return (
    <>
      <PageHeader title="Referrals" subtitle={`Who brought in whom. A $${bonus} bonus is due to the referrer once the referred investor's payment is confirmed.`} />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {([['due', `To pay (${dueCount})`], ['waiting', 'Waiting for the investor to pay'], ['paid', 'Already paid'], ['all', 'Everything']] as const).map(([k, label]) => (
          <button key={k} onClick={() => setView(k)} className={`rounded-full border px-3 py-1 ${view === k ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 text-navy-700 hover:bg-navy-50'}`}>{label}</button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <label className="text-navy-600" htmlFor="bonus-method">How are you giving the bonus?</label>
        <select id="bonus-method" value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="input !w-auto !py-1.5">
          <option value="account">Credited to their account (added to their next payout)</option>
          <option value="zelle">Sent by Zelle</option>
          <option value="crypto">Sent by crypto</option>
          <option value="other">Paid another way</option>
        </select>
      </div>
      {dueCount > 0 && <p className="mb-4 text-sm text-navy-600">Total bonuses still to pay: <strong><Money v={dueCount * bonus} /></strong></p>}
      {err && <div className="mb-4"><ErrorBox message={err} /></div>}
      {loading ? <Loading /> : error || !data ? <ErrorBox message={error ?? 'Could not load referrals'} /> : groups.length === 0 ? <Empty title="Nothing in this view" text="When someone invests using a referral code, they appear here." /> : (
        <div className="space-y-5">
          {groups.map((g, gi) => {
            const due = g.rows.filter(isDue);
            return (
              <section key={g.referrer?.id ?? gi} className="card !p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-serif text-xl text-navy-900">{g.referrer?.name ?? 'Unknown referrer'}</p>
                    <p className="text-xs text-navy-400">{g.referrer?.investorId ?? ''} {g.referrer?.email} {g.referrer?.code && <>· code <span className="font-mono">{g.referrer.code}</span></>}</p>
                    <p className="mt-1 text-sm text-navy-600">Referred {g.rows.length} · to pay <strong><Money v={due.length * bonus} /></strong></p>
                    {g.referrer?.repayment && <p className="mt-1 text-xs text-navy-500">Pay to: {g.referrer.repayment.method} · <span className="whitespace-pre-wrap break-all">{g.referrer.repayment.details}</span></p>}
                  </div>
                  {due.length > 1 && <button onClick={() => mark(due)} className="btn btn-gold btn-sm">Mark all {due.length} as paid</button>}
                </div>
                <div className="table-wrap mt-4">
                  <table className="table min-w-[560px]">
                    <thead><tr><th>Referred investor</th><th>Invested</th><th>Date</th><th>Payment</th><th>Bonus</th><th /></tr></thead>
                    <tbody>
                      {g.rows.map((r) => (
                        <tr key={r.id}>
                          <td className="font-medium text-navy-900">{r.referredName}<p className="text-xs font-normal text-navy-400">{r.referredEmail}</p></td>
                          <td><Money v={r.amount} currency={r.currency} /><p className="text-xs text-navy-400">{r.reference}</p></td>
                          <td>{date(r.createdAt)}</td>
                          <td><Badge>{r.status}</Badge></td>
                          <td>{r.bonusPaidAt ? <span className="text-emerald-700">{r.bonusMethod === 'account' ? 'Credited' : r.bonusMethod === 'zelle' ? 'Zelle' : r.bonusMethod === 'crypto' ? 'Crypto' : 'Paid'} {date(r.bonusPaidAt)}</span> : r.status === 'paid' ? <span className="font-medium text-amber-700">${bonus} to pay</span> : <span className="text-navy-400">Not yet due</span>}</td>
                          <td className="whitespace-nowrap">{r.bonusPaidAt ? <button onClick={() => mark([r], true)} className="btn btn-outline-dark btn-sm">Undo</button> : r.status === 'paid' ? <button onClick={() => mark([r])} className="btn btn-gold btn-sm">Mark paid</button> : null}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
