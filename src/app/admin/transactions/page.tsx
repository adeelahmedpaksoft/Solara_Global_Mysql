'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { dateTime, methodLabel } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

interface Tx { id: string; reference: string; name: string; email: string; amount: number; currency: string; status: string; method: string | null; percentage: number | null; months: number | null; createdAt: string; paidAt: string | null; requestedAmount?: number | null; receivedAmount?: number | null; confirmedBy?: string | null; agreementId?: string | null }
const FILTERS = ['all', 'paid', 'pending', 'failed'] as const;

export default function Transactions() {
  const [f, setF] = useState<(typeof FILTERS)[number]>('all');
  const [err, setErr] = useState('');
  const { data, error, loading, reload } = useApi<{ items: Tx[] }>(`/admin/transactions${f === 'all' ? '' : `?status=${f}`}`);
  const [confirming, setConfirming] = useState<Tx | null>(null);
  const [received, setReceived] = useState('');
  const [busy, setBusy] = useState(false);
  async function reject(id: string) {
    if (!confirm('Reject this investment?')) return;
    try { await api(`/admin/transactions/${id}/reject`, { method: 'POST' }); reload(); } catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); }
  }
  function openConfirm(t: Tx) { setErr(''); setReceived(String(t.amount)); setConfirming(t); }
  const receivedNum = Number(received.replace(/,/g, ''));
  const receivedOk = Number.isFinite(receivedNum) && receivedNum > 0;
  const differs = confirming ? receivedOk && Math.abs(receivedNum - confirming.amount) > 0.004 : false;
  async function doConfirm() {
    if (!confirming || !receivedOk) return;
    setBusy(true);
    try { await api(`/admin/transactions/${confirming.id}/confirm`, { method: 'POST', body: { receivedAmount: receivedNum } }); setConfirming(null); reload(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Failed'); setConfirming(null); }
    finally { setBusy(false); }
  }
  return (
    <>
      <PageHeader title="View Transactions" subtitle="Every registered investment. Processing ones wait for you to confirm the received payment." />
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <button key={x} onClick={() => setF(x)} className={`rounded-full border px-4 py-2 text-sm font-medium capitalize transition ${f === x ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-100 bg-white text-navy-600 hover:border-navy-300'}`}>{x === 'pending' ? 'processing' : x}</button>
        ))}
      </div>
      {err && <div className="mb-4"><ErrorBox message={err} /></div>}
      {loading ? <Loading /> : error || !data ? <ErrorBox message={error ?? 'Could not load transactions'} /> : data.items.length === 0 ? <Empty title="No transactions" /> : (
        <div className="table-wrap">
          <table className="table min-w-[900px]">
            <thead><tr><th>Reference</th><th>Investor</th><th>Amount</th><th>Plan</th><th>Method</th><th>Created</th><th>Paid</th><th>Status</th><th>Agreement</th><th /></tr></thead>
            <tbody>
              {data.items.map((t) => (
                <tr key={t.id}>
                  <td className="font-mono text-xs">{t.reference}</td>
                  <td><p className="font-medium text-navy-900">{t.name}</p><p className="text-xs text-navy-400">{t.email}</p></td>
                  <td className="font-medium text-navy-900">
                    <Money v={t.amount} currency={t.currency} />
                    {t.status === 'pending' && <p className="text-[11px] font-normal text-navy-400">invested (to be paid)</p>}
                    {t.requestedAmount != null && Math.abs(t.requestedAmount - t.amount) > 0.004 && <p className="text-[11px] font-normal text-amber-600">requested <Money v={t.requestedAmount} currency={t.currency} />, received <Money v={t.amount} currency={t.currency} /></p>}
                  </td>
                  <td>{t.months ? `${t.months} months · ${t.percentage}%` : '—'}</td>
                  <td>{methodLabel(t.method)}</td>
                  <td>{dateTime(t.createdAt)}</td>
                  <td>{dateTime(t.paidAt)}</td>
                  <td><Badge>{t.status}</Badge></td>
                  <td>{t.agreementId ? <a href={`/api/files/document/${t.agreementId}`} className="text-sm font-medium text-gold-700 hover:underline">Download PDF</a> : '—'}</td>
                  <td className="whitespace-nowrap">{t.status === 'pending' && (<div className="flex items-center gap-2"><span className="rounded-lg bg-navy-50 px-2.5 py-1 text-sm font-semibold text-navy-900" title="Amount the investor said they would send"><Money v={t.amount} currency={t.currency} /></span><button onClick={() => openConfirm(t)} className="btn btn-gold btn-sm">Confirm payment</button> <button onClick={() => reject(t.id)} className="btn btn-outline-dark btn-sm">Reject</button></div>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="font-serif text-2xl text-navy-900">Confirm payment</h2>
            <p className="mt-1 text-sm text-navy-500">{confirming.name} · <span className="font-mono">{confirming.reference}</span></p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-navy-500">Amount the investor said</dt><dd className="font-semibold text-navy-900"><Money v={confirming.amount} currency={confirming.currency} /></dd></div>
              <div className="flex justify-between"><dt className="text-navy-500">Method</dt><dd>{methodLabel(confirming.method)}</dd></div>
            </dl>
            <label htmlFor="rcv" className="mt-5 block text-sm font-medium text-navy-800">Amount actually received (USD)</label>
            <input id="rcv" className="input mt-1" inputMode="decimal" value={received} onChange={(e) => setReceived(e.target.value)} autoFocus />
            {differs && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                The received amount is different from the amount the investor said. The investment will be recorded as <strong><Money v={receivedNum} currency={confirming.currency} /></strong> and the returns will be calculated on that amount.
              </p>
            )}
            {!receivedOk && <p className="mt-2 text-sm text-red-600">Enter an amount greater than 0.</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setConfirming(null)} className="btn btn-outline-dark btn-sm" disabled={busy}>Cancel</button>
              <button onClick={doConfirm} className="btn btn-gold btn-sm" disabled={busy || !receivedOk}>{busy ? 'Confirming…' : 'Confirm payment'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
