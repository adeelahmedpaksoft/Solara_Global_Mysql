'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Badge, ErrorBox, Loading, PageHeader } from '@/components/ui';

interface Admin { id: string; name: string; email: string; status: string; hasPassword: boolean; lastLoginAt: string | null; createdAt: string }

export default function Team() {
  const { data, error, loading, reload } = useApi<{ me: string; items: Admin[] }>('/admin/team');
  const [form, setForm] = useState({ name: '', email: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');

  function report(r: { emailed: boolean; link: string }, who: string) {
    setNotice(r.emailed ? `An email with a "create your password" link was sent to ${who}.` : `The email could not be sent. Give this link to ${who} yourself (valid 48 hours): ${r.link}`);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(''); setNotice('');
    try { const r = await api<{ emailed: boolean; link: string }>('/admin/team', { body: form }); report(r, form.email); setForm({ name: '', email: '' }); reload(); }
    catch (x) { setErr(x instanceof Error ? x.message : 'Failed'); }
    setBusy(false);
  }
  async function resend(a: Admin) {
    setErr(''); setNotice('');
    try { report(await api<{ emailed: boolean; link: string }>(`/admin/team/${a.id}/resend-setup`, { method: 'POST' }), a.email); } catch (x) { setErr(x instanceof Error ? x.message : 'Failed'); }
  }
  async function remove(a: Admin) {
    if (!confirm(`Remove admin access for ${a.name} (${a.email})? This deletes their admin account.`)) return;
    setErr(''); setNotice('');
    try { await api(`/admin/team/${a.id}`, { method: 'DELETE' }); setNotice(`${a.name} was removed.`); reload(); } catch (x) { setErr(x instanceof Error ? x.message : 'Failed'); }
  }

  return (
    <>
      <PageHeader title="Admin Team" subtitle="People who can sign in to this admin panel. Each person creates their own password from an emailed link." />
      <form onSubmit={add} className="card mb-8 grid max-w-3xl gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label className="label" htmlFor="adm-name">Full name</label><input id="adm-name" className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="adm-email">Email</label><input id="adm-email" type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <button className="btn btn-gold" disabled={busy}>{busy ? 'Adding…' : 'Add admin'}</button>
      </form>
      {err && <div className="mb-4"><ErrorBox message={err} /></div>}
      {notice && <div className="mb-4 break-all rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
      {loading ? <Loading /> : error || !data ? <ErrorBox message={error ?? 'Could not load the team'} /> : (
        <div className="table-wrap">
          <table className="table min-w-[640px]">
            <thead><tr><th>Name</th><th>Email</th><th>Added</th><th>Last login</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data.items.map((a) => (
                <tr key={a.id}>
                  <td className="font-medium text-navy-900">{a.name}{a.id === data.me && <span className="ml-2 text-xs text-gold-700">(you)</span>}</td>
                  <td>{a.email}</td>
                  <td>{date(a.createdAt)}</td>
                  <td>{a.hasPassword ? date(a.lastLoginAt) : <span className="text-amber-600">Password not set</span>}</td>
                  <td><Badge>{a.status}</Badge></td>
                  <td className="whitespace-nowrap">
                    {!a.hasPassword && <button onClick={() => resend(a)} className="btn btn-outline-dark btn-sm mr-2">Resend link</button>}
                    {a.id !== data.me && <button onClick={() => remove(a)} className="btn btn-sm border border-red-300 text-red-700 hover:bg-red-50">Remove</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
