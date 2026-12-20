'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';
import { AddInvestorForm } from '@/components/AddInvestorForm';

interface Investor { id: string; investorId?: string | null; name: string; email: string; phone: string | null; country: string | null; status: string; hasPassword: boolean; lastLoginAt: string | null; createdAt: string; totalInvested: number; investmentCount: number; funded: boolean; pendingCount: number; repaymentMethod: string | null }

export default function Investors() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const { data, error, loading, reload } = useApi<{ items: Investor[] }>(`/admin/investors${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'funded' | 'unfunded'>('all');
  const [days, setDays] = useState(14);
  const [unfCount, setUnfCount] = useState<number | null>(null);
  const [unfText, setUnfText] = useState('');

  async function previewUnfunded() {
    setActionError(''); setUnfText('');
    if (days < 14) { setActionError('Please enter 14 days or more.'); return; }
    try { const r = await api<{ count: number }>('/admin/investors/delete-unfunded', { method: 'POST', body: { olderThanDays: days, dryRun: true } }); setUnfCount(r.count); }
    catch (e) { setActionError(e instanceof Error ? e.message : 'Failed'); }
  }
  async function deleteUnfunded() {
    try {
      const r = await api<{ investors?: number }>('/admin/investors/delete-unfunded', { method: 'POST', body: { olderThanDays: days, confirm: 'DELETE UNFUNDED' } });
      setNotice(`${r.investors ?? 0} unfunded account(s) were deleted.`); setUnfCount(null); setUnfText(''); reload();
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function toggle(i: Investor) {
    const next = i.status === 'active' ? 'suspended' : 'active';
    if (next === 'suspended' && !confirm(`Suspend ${i.name}? They will no longer be able to sign in.`)) return;
    try { await api(`/admin/investors/${i.id}`, { method: 'PATCH', body: { status: next } }); reload(); } catch (e) { setActionError(e instanceof Error ? e.message : 'Failed'); }
  }

  async function remove(i: Investor) {
    if (!confirm(`Delete ${i.name} (${i.email}) permanently?\n\nThis also deletes their investments, payments and signed agreements. This cannot be undone.`)) return;
    try { await api(`/admin/investors/${i.id}`, { method: 'DELETE' }); setNotice(`${i.name} was deleted.`); reload(); } catch (e) { setActionError(e instanceof Error ? e.message : 'Failed'); }
  }
  async function resend(i: Investor) {
    try {
      const r = await api<{ emailed: boolean; link: string }>(`/admin/investors/${i.id}/resend-setup`, { method: 'POST' });
      setNotice(r.emailed ? `A new password link was emailed to ${i.email}.` : `Email could not be sent. Give this link to ${i.name} yourself: ${r.link}`);
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Failed'); }
  }
  const shown = (data?.items ?? []).filter((i) => (filter === 'all' ? true : filter === 'funded' ? i.funded : !i.funded));

  return (
    <>
      <PageHeader
        title="Manage Investors"
        subtitle="Accounts are created automatically when someone invests. You can also add an investor by hand."
        action={<button type="button" onClick={() => setAddOpen((o) => !o)} className="btn btn-gold btn-sm">{addOpen ? 'Close' : '+ Add investor'}</button>}
      />
      {addOpen && <AddInvestorForm onCancel={() => setAddOpen(false)} onDone={(m) => { setAddOpen(false); setNotice(m); setActionError(''); reload(); }} />}
      <form onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }} className="mb-6 flex max-w-md gap-2">
        <div className="relative flex-1"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-300" /><input className="input pl-10" placeholder="Search name, email or investor ID" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <button className="btn btn-navy">Search</button>
      </form>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-navy-500">Show:</span>
        {([['all', 'All'], ['funded', 'Funded (paid)'], ['unfunded', 'Never funded']] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-full border px-3 py-1 ${filter === k ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-200 text-navy-700 hover:bg-navy-50'}`}>{label}</button>
        ))}
      </div>
      {actionError && <div className="mb-4"><ErrorBox message={actionError} /></div>}
      {notice && <div className="mb-4 break-all rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
      {loading ? <Loading /> : error || !data ? <ErrorBox message={error ?? 'Could not load investors'} /> : shown.length === 0 ? <Empty title="No investors found" /> : (
        <div className="table-wrap">
          <table className="table min-w-[720px]">
            <thead><tr><th>ID</th><th>Investor</th><th>Country</th><th>Investments</th><th>Total</th><th>Funded</th><th>Repayment</th><th>Joined</th><th>Last login</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id}>
                  <td className="font-mono text-xs">{i.investorId ?? '—'}</td>
                  <td><Link href={`/admin/investors/${i.id}`} className="font-medium text-navy-900 underline-offset-2 hover:text-gold-700 hover:underline">{i.name}</Link><p className="text-xs text-navy-400">{i.email}</p></td>
                  <td>{i.country ?? '—'}</td>
                  <td>{i.investmentCount}</td>
                  <td className="font-medium text-navy-900"><Money v={i.totalInvested} /></td>
                  <td>{i.funded ? <span className="text-emerald-700">Yes</span> : i.pendingCount > 0 ? <span className="text-amber-600">Waiting for payment</span> : <span className="text-navy-400">No</span>}</td>
                  <td>{i.repaymentMethod ?? <span className="text-navy-300">Not chosen</span>}</td>
                  <td>{date(i.createdAt)}</td>
                  <td>{i.hasPassword ? date(i.lastLoginAt) : <span className="text-amber-600">Password not set</span>}</td>
                  <td><Badge>{i.status}</Badge></td>
                  <td className="whitespace-nowrap"><div className="flex gap-2">
                    <button onClick={() => toggle(i)} className="btn btn-outline-dark btn-sm">{i.status === 'active' ? 'Suspend' : 'Reactivate'}</button>
                    {!i.hasPassword && <button onClick={() => resend(i)} className="btn btn-outline-dark btn-sm">Resend link</button>}
                    <button onClick={() => remove(i)} className="btn btn-sm border border-red-300 text-red-700 hover:bg-red-50">Delete</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-12 rounded-2xl border border-amber-200 bg-amber-50/50 p-6">
        <h2 className="font-serif text-xl text-amber-900">Clean up: accounts that never funded</h2>
        <p className="mt-1 text-sm text-amber-900/80">Deletes accounts with no confirmed payment that were created more than the number of days below ago. Accounts that have a confirmed (paid) investment are never touched.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div><label className="label" htmlFor="unf-days">Older than (days)</label><input id="unf-days" type="number" min={14} max={3650} className="input w-32" value={days} onChange={(e) => { setDays(Number(e.target.value) || 0); setUnfCount(null); }} /><p className="mt-1 text-xs text-amber-900/70">Minimum 14 days.</p></div>
          <button onClick={previewUnfunded} className="btn btn-outline-dark btn-sm">Check how many</button>
        </div>
        {unfCount !== null && (unfCount === 0 ? <p className="mt-3 text-sm text-navy-600">No accounts match.</p> : (
          <div className="mt-4 max-w-md space-y-3">
            <p className="text-sm text-amber-900"><strong>{unfCount}</strong> account(s) would be deleted, together with their unpaid investments. Type <strong>DELETE UNFUNDED</strong> to confirm.</p>
            <input className="input" value={unfText} onChange={(e) => setUnfText(e.target.value)} aria-label="Type DELETE UNFUNDED" />
            <button onClick={deleteUnfunded} disabled={unfText !== 'DELETE UNFUNDED'} className="btn btn-sm bg-red-700 text-white hover:bg-red-800 disabled:opacity-40">Delete {unfCount} account(s)</button>
          </div>
        ))}
      </div>
    </>
  );
}
