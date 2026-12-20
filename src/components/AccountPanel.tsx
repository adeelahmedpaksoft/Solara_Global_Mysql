'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth, type User } from '@/lib/auth-context';
import { PasswordInput, PasswordRules, passwordValid } from '@/components/PasswordInput';
import { ErrorBox } from '@/components/ui';

/** "My account": edit your details and change your password. Used by both the investor portal and the admin panel. */
export function AccountPanel() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', country: user?.country ?? '', address: user?.address ?? '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(''); setErr('');
    try {
      const r = await api<{ user: User }>('/auth/profile', { method: 'PATCH', body: form });
      setUser(r.user); setMsg('Your details were saved.');
    } catch (x) { setErr(x instanceof Error ? x.message : 'Could not save'); }
    setBusy(false);
  }
  async function changePw(e: React.FormEvent) {
    e.preventDefault(); setPwMsg(''); setPwErr('');
    if (!passwordValid(pw.next)) return setPwErr('Your new password does not meet all the rules below');
    if (pw.next !== pw.again) return setPwErr('The two new passwords do not match');
    setPwBusy(true);
    try {
      await api('/auth/change-password', { method: 'POST', body: { currentPassword: pw.current, newPassword: pw.next } });
      setPw({ current: '', next: '', again: '' }); setPwMsg('Your password was changed.');
    } catch (x) { setPwErr(x instanceof Error ? x.message : 'Could not change the password'); }
    setPwBusy(false);
  }

  const [rep, setRep] = useState({ method: user?.repayment?.method ?? '', details: user?.repayment?.details ?? '' });
  const [repMsg, setRepMsg] = useState('');
  const [repErr, setRepErr] = useState('');
  const [repBusy, setRepBusy] = useState(false);
  const REP_HELP: Record<string, string> = {
    bank_wire: 'Bank name, account holder name, account number / IBAN and SWIFT or routing number',
    crypto: 'Coin and network (for example USDT on TRC20) and your wallet address',
    zelle: 'The email address or US phone number registered with your Zelle',
  };
  async function saveRepayment(e: React.FormEvent) {
    e.preventDefault(); setRepMsg(''); setRepErr('');
    if (!rep.method) return setRepErr('Choose how you want to be paid');
    setRepBusy(true);
    try {
      const r = await api<{ user: User }>('/auth/repayment', { method: 'PATCH', body: rep });
      setUser(r.user); setRepMsg('Your repayment method was saved.');
    } catch (x) { setRepErr(x instanceof Error ? x.message : 'Could not save'); }
    setRepBusy(false);
  }

  return (
    <div className="grid max-w-4xl gap-8 lg:grid-cols-2">
      {user?.role === 'investor' && (
        <form onSubmit={saveRepayment} className="card space-y-4 lg:col-span-2">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">Repayment method</h2>
            <p className="mt-1 text-sm text-navy-500">Tell us how you want to receive your payout when your investment plan ends. Our team sees this, so please keep it up to date.</p>
          </div>
          <fieldset className="grid gap-3 sm:grid-cols-3">
            <legend className="sr-only">Repayment method</legend>
            {[['bank_wire', 'Bank wire'], ['crypto', 'Cryptocurrency'], ['zelle', 'Zelle']].map(([id, label]) => (
              <label key={id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${rep.method === id ? 'border-gold-500 bg-gold-50' : 'border-navy-200'}`}>
                <input type="radio" name="repay" value={id} checked={rep.method === id} onChange={() => setRep({ ...rep, method: id })} />
                <span className="font-medium text-navy-900">{label}</span>
              </label>
            ))}
          </fieldset>
          {rep.method && (
            <div>
              <label className="label" htmlFor="rep-details">Payment details</label>
              <textarea id="rep-details" className="input min-h-[96px]" value={rep.details} onChange={(e) => setRep({ ...rep, details: e.target.value })} placeholder={REP_HELP[rep.method]} />
              <p className="mt-1 text-xs text-navy-400">{REP_HELP[rep.method]}</p>
            </div>
          )}
          {repErr && <ErrorBox message={repErr} />}
          {repMsg && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{repMsg}</p>}
          <button className="btn btn-gold" disabled={repBusy}>{repBusy ? 'Saving…' : 'Save repayment method'}</button>
        </form>
      )}
      <form onSubmit={saveProfile} className="card space-y-4">
        <h2 className="font-serif text-2xl text-navy-900">Your details</h2>
        <div><label className="label">Email (used to sign in)</label><input className="input bg-navy-50" value={user?.email ?? ''} readOnly /></div>
        <div><label className="label" htmlFor="acc-name">Full name</label><input id="acc-name" className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="acc-phone">Phone</label><input id="acc-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div><label className="label" htmlFor="acc-country">Country</label><input id="acc-country" className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
        <div><label className="label" htmlFor="acc-address">Address</label><input id="acc-address" className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        {err && <ErrorBox message={err} />}
        {msg && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</p>}
        <button className="btn btn-gold" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</button>
      </form>
      <form onSubmit={changePw} className="card space-y-4">
        <h2 className="font-serif text-2xl text-navy-900">Change password</h2>
        <div><label className="label" htmlFor="pw-cur">Current password</label><PasswordInput id="pw-cur" autoComplete="current-password" value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} /></div>
        <div><label className="label" htmlFor="pw-new">New password</label><PasswordInput id="pw-new" autoComplete="new-password" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} /></div>
        <PasswordRules password={pw.next} />
        <div><label className="label" htmlFor="pw-again">Repeat new password</label><PasswordInput id="pw-again" autoComplete="new-password" value={pw.again} onChange={(v) => setPw({ ...pw, again: v })} /></div>
        {pwErr && <ErrorBox message={pwErr} />}
        {pwMsg && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{pwMsg}</p>}
        <button className="btn btn-gold" disabled={pwBusy}>{pwBusy ? 'Changing…' : 'Change password'}</button>
      </form>
    </div>
  );
}
