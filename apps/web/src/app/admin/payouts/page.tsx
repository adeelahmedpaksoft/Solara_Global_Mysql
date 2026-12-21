'use client';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Money } from '@/components/Money';
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

interface Payout {
  id: string; reference: string; investorId: string | null; name: string; email: string; phone: string | null;
  amount: number; currency: string; months: number | null; percentage: number | null; totalReturn: number; referralBonus: number; totalPayout: number;
  startDate: string | null; payoutDate: string | null; repayment: { method: string; details: string } | null;
  paidOutAt: string | null; paidOutBy: string | null;
}
type View = 'upcoming' | '30' | '90' | 'paid' | 'all';

const DAY = 86_400_000;
const daysLeft = (d: string | null) => (d ? Math.ceil((new Date(d).getTime() - Date.now()) / DAY) : null);

export default function Payouts() {
  const { data, error, loading, reload } = useApi<{ items: Payout[] }>('/admin/payouts');
  const [view, setView] = useState<View>('upcoming');
  const [method, setMethod] = useState('all');
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    const all = data?.items ?? [];
    return all.filter((p) => {
      const left = daysLeft(p.payoutDate);
      if (view === 'upcoming' && p.paidOutAt) return false;
      if (view === '30' && (p.paidOutAt || left === null || left > 30)) return false;
      if (view === '90' && (p.paidOutAt || left === null || left > 90)) return false;
      if (view === 'paid' && !p.paidOutAt) return false;
      if (method !== 'all' && (p.repayment?.method ?? 'none') !== method) return false;
      return true;
    });
  }, [data, view, method]);

  const methods = useMemo(() => Array.from(new Set((data?.items ?? []).map((p) => p.repayment?.method ?? 'none'))), [data]);
  const dueTotal = rows.filter((p) => !p.paidOutAt).reduce((s, p) => s + p.totalPayout, 0);

  async function mark(p: Payout, undo = false) {
    if (!undo && !confirm(`Mark the payout for ${p.name} (${p.reference}) as paid? Do this only after you have sent the money.`)) return;
    setErr('');
    try { await api(`/admin/payouts/${p.id}/mark-paid`, { method: 'POST', body: { undo } }); reload(); } catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); }
  }

  return (
    <>
      <PageHeader title="Payouts" subtitle="Who is going to be paid, when, how much, and how they want to receive it. Sorted by payout date." />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {([['upcoming', 'All upcoming'], ['30', 'Next 30 days'], ['90', 'Next 90 days'], ['paid', 'Already paid'], ['all', 'Everything']] as const).map(([k, label]) => (
          <button key={k} onClick={() => setView(k)} className={`rounded-full border px-3 py-1 ${view === k ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 text-navy-700 hover:bg-navy-50'}`}>{label}</button>
        ))}
        <select className="input ml-2 w-auto py-1" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Repayment method">
          <option value="all">All repayment methods</option>
          {methods.map((m) => <option key={m} value={m}>{m === 'none' ? 'Not chosen' : m}</option>)}
        </select>
      </div>
      {rows.length > 0 && <p className="mb-4 text-sm text-navy-600">{rows.length} payout(s) shown · still to pay: <strong><Money v={dueTotal} /></strong> (principal plus return, plus any referral bonus credited)</p>}
      {err && <div className="mb-4"><ErrorBox message={err} /></div>}
      {loading ? <Loading /> : error || !data ? <ErrorBox message={error ?? 'Could not load payouts'} /> : rows.length === 0 ? <Empty title="No payouts in this view" /> : (
        <div className="table-wrap">
          <table className="table min-w-[900px]">
            <thead><tr><th>Payout date</th><th>Investor</th><th>Invested</th><th>Plan</th><th>To pay (total)</th><th>Repayment method</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rows.map((p) => {
                const left = daysLeft(p.payoutDate);
                return (
                  <tr key={p.id}>
                    <td className="whitespace-nowrap font-medium text-navy-900">{date(p.payoutDate)}{!p.paidOutAt && left !== null && <p className={`text-xs font-normal ${left < 0 ? 'text-red-600' : left <= 30 ? 'text-amber-600' : 'text-navy-400'}`}>{left < 0 ? `${-left} day(s) overdue` : left === 0 ? 'today' : `in ${left} day(s)`}</p>}</td>
                    <td>{p.name}<p className="text-xs text-navy-400">{p.investorId ?? ''} {p.email}</p></td>
                    <td><Money v={p.amount} currency={p.currency} /><p className="text-xs text-navy-400">{p.reference}</p></td>
                    <td>{p.months} months · {p.percentage}%</td>
                    <td className="font-semibold text-navy-900"><Money v={p.totalPayout} currency={p.currency} />{p.referralBonus > 0 && <p className="text-xs font-normal text-emerald-700">includes <Money v={p.referralBonus} currency={p.currency} /> referral bonus<br />(<Money v={p.totalReturn} currency={p.currency} /> + <Money v={p.referralBonus} currency={p.currency} />)</p>}</td>
                    <td>
                      {p.repayment ? (<><button onClick={() => setOpen(open === p.id ? null : p.id)} className="underline decoration-dotted">{p.repayment.method}</button>{open === p.id && <p className="mt-1 max-w-xs whitespace-pre-wrap break-all rounded-lg bg-navy-50 p-2 text-xs">{p.repayment.details}</p>}</>) : <span className="text-amber-600">Not chosen</span>}
                    </td>
                    <td>{p.paidOutAt ? <span className="text-emerald-700">Paid {date(p.paidOutAt)}</span> : <span className="text-navy-500">To pay</span>}</td>
                    <td className="whitespace-nowrap">{p.paidOutAt ? <button onClick={() => mark(p, true)} className="btn btn-outline-dark btn-sm">Undo</button> : <button onClick={() => mark(p)} className="btn btn-gold btn-sm">Mark as paid</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
