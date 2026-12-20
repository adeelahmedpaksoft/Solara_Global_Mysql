'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { ErrorBox } from '@/components/ui';

interface Config { plans: { id: string; months: number; percentage: number }[]; paymentMethods: { id: string; label: string }[] }
interface Result { investorId: string | null; reference: string | null; emailed: boolean; link: string }

const today = () => new Date().toISOString().slice(0, 10);

/** Lets an admin add an investor by hand, optionally with their investment. */
export function AddInvestorForm({ onDone, onCancel }: { onDone: (message: string) => void; onCancel: () => void }) {
  const { data: cfg } = useApi<Config>('/checkout/config');
  const [f, setF] = useState({ name: '', email: '', phone: '', country: '', address: '' });
  const [withInvestment, setWithInvestment] = useState(true);
  const [inv, setInv] = useState({ amount: '', planId: 'p12', method: 'bank_wire', status: 'paid', startDate: today() });
  const [sendEmail, setSendEmail] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  const setI = (k: keyof typeof inv) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setInv((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const amount = Number(inv.amount.replace(/[^\d.]/g, ''));
    if (withInvestment && !(amount > 0)) { setError('Enter the investment amount.'); return; }
    setBusy(true);
    try {
      const r = await api<Result>('/admin/investors', {
        body: {
          ...f,
          sendEmail,
          ...(withInvestment ? { investment: { amount, planId: inv.planId, method: inv.method, status: inv.status, ...(inv.status === 'paid' ? { startDate: inv.startDate } : {}) } } : {}),
        },
      });
      const who = `${f.name}${r.investorId ? ` (${r.investorId})` : ''}`;
      onDone(
        r.emailed
          ? `${who} was added. A "create your password" email was sent to ${f.email}.${r.reference ? ` Investment reference: ${r.reference}.` : ''}`
          : `${who} was added${sendEmail ? ', but the email could not be sent' : ''}. Give this link to the investor so they can create their password (valid 48 hours): ${r.link}${r.reference ? ` Investment reference: ${r.reference}.` : ''}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the investor');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-8 rounded-2xl border border-navy-100 bg-white p-6 shadow-sm">
      <h2 className="font-serif text-xl text-navy-900">Add an investor</h2>
      <p className="mt-1 text-sm text-navy-500">For investors who did not use the website. They get an email to create their password.</p>
      {error && <div className="mt-4"><ErrorBox message={error} /></div>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="ai-name">Full name *</label><input id="ai-name" className="input" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="ai-email">Email *</label><input id="ai-email" type="email" className="input" required value={f.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="ai-phone">Phone</label><input id="ai-phone" className="input" value={f.phone} onChange={set('phone')} /></div>
        <div><label className="label" htmlFor="ai-country">Country</label><input id="ai-country" className="input" value={f.country} onChange={set('country')} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="ai-address">Address</label><input id="ai-address" className="input" value={f.address} onChange={set('address')} /></div>
      </div>

      <label className="mt-5 flex items-center gap-2 text-sm text-navy-800">
        <input type="checkbox" checked={withInvestment} onChange={(e) => setWithInvestment(e.target.checked)} /> Also record an investment for this person
      </label>
      {withInvestment && (
        <div className="mt-4 grid gap-4 rounded-xl border border-navy-100 bg-navy-50/40 p-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="ai-amount">Amount (USD) *</label><input id="ai-amount" inputMode="decimal" className="input" value={inv.amount} onChange={setI('amount')} placeholder="e.g. 5000" /></div>
          <div>
            <label className="label" htmlFor="ai-plan">Plan</label>
            <select id="ai-plan" className="input" value={inv.planId} onChange={setI('planId')}>
              {(cfg?.plans ?? []).map((p) => <option key={p.id} value={p.id}>{p.months} months · {p.percentage}%</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="ai-method">Payment method</label>
            <select id="ai-method" className="input" value={inv.method} onChange={setI('method')}>
              {(cfg?.paymentMethods ?? []).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="ai-status">Payment status</label>
            <select id="ai-status" className="input" value={inv.status} onChange={setI('status')}>
              <option value="paid">Paid: the money has already been received</option>
              <option value="pending">Waiting for payment</option>
            </select>
          </div>
          {inv.status === 'paid' && (
            <div><label className="label" htmlFor="ai-start">Start date</label><input id="ai-start" type="date" max={today()} className="input" value={inv.startDate} onChange={setI('startDate')} /></div>
          )}
        </div>
      )}

      <label className="mt-5 flex items-center gap-2 text-sm text-navy-800">
        <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} /> Email the investor a link to create their password
      </label>
      <div className="mt-5 flex gap-2">
        <button disabled={busy} className="btn btn-navy">{busy ? 'Saving…' : 'Add investor'}</button>
        <button type="button" onClick={onCancel} className="btn btn-outline-dark">Cancel</button>
      </div>
    </form>
  );
}
