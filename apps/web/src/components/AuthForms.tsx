'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth, type User } from '@/lib/auth-context';
import { PasswordInput, PasswordRules, passwordValid } from './PasswordInput';
import { ErrorBox } from './ui';

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="bg-sky-fade px-6 py-20">
      <div className="mx-auto max-w-md">
        <div className="card !p-9">
          <img src="/logo-ring.svg" alt="" aria-hidden className="mx-auto mb-5 h-14 w-auto" />
          <h1 className="text-center font-serif text-4xl text-navy-900">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-sm text-navy-500">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function LoginForm() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get('next');
  const timedOut = sp.get('reason') === 'timeout';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // after 3 failed attempts + 20 minutes the investor must confirm the email connected to the account
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const go = (u: User) => router.replace(next && next.startsWith('/') ? next : u.role === 'admin' ? '/admin' : '/portal');
  useEffect(() => { if (!loading && user) go(user); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [loading, user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { go(await login(email, password)); } catch (err) {
      if (err instanceof ApiError && err.code === 'RESET_REQUIRED') { setResetMode(true); setPassword(''); setError(''); }
      else setError(err instanceof Error ? err.message : 'Login failed');
      setBusy(false);
    }
  }

  async function sendReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await api('/auth/forgot-password', { body: { email: resetEmail } }); setResetSent(true); } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); }
    setBusy(false);
  }

  if (resetMode)
    return (
      <Shell title="Confirm your email" subtitle="For your security, set up a new password">
        {resetSent ? (
          <div className="space-y-4 text-center text-navy-600">
            <p>If an account exists for <strong>{resetEmail}</strong>, we have sent a link to set up your new password. It is valid for 1 hour.</p>
            <button type="button" onClick={() => { setResetMode(false); setResetSent(false); }} className="text-sm text-gold-700 hover:underline">Back to login</button>
          </div>
        ) : (
          <form onSubmit={sendReset} className="space-y-5">
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Your account was locked earlier after 3 incorrect password attempts. To unlock it, please write the email connected to your login and we will send you a link to set up a new password.</p>
            <div><label className="label" htmlFor="reset-email">Email connected to your login</label><input id="reset-email" type="email" required autoComplete="email" className="input" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} /></div>
            {error && <ErrorBox message={error} />}
            <button className="btn btn-gold w-full" disabled={busy}>{busy ? 'Sending…' : 'Send me the link'}</button>
          </form>
        )}
      </Shell>
    );

  return (
    <Shell title="Investor login" subtitle="Access your private investor portal">
      <form onSubmit={submit} className="space-y-5">
        {timedOut && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">You were signed out because there was no activity for a few minutes. Please sign in again.</p>}
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label" htmlFor="password">Password</label><PasswordInput id="password" autoComplete="current-password" value={password} onChange={setPassword} /></div>
        {error && <ErrorBox message={error} />}
        <button className="btn btn-gold w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <div className="flex justify-between text-sm">
          <Link href="/forgot-password" className="text-gold-700 hover:underline">Forgot password?</Link>
          <Link href="/invest" className="text-navy-500 hover:underline">Not an investor yet?</Link>
        </div>
      </form>
    </Shell>
  );
}

export function SetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { setUser } = useAuth();
  const email = params.get('email') ?? '';
  const token = params.get('token') ?? '';
  const investorId = params.get('id') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordValid(password)) return setError('Your password does not meet all the rules below');
    if (password !== confirm) return setError('The two passwords do not match');
    setBusy(true);
    setError('');
    try {
      const r = await api<{ user: User }>('/auth/set-password', { body: { email, token, password } });
      setUser(r.user);
      router.replace(r.user.role === 'admin' ? '/admin' : '/portal');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not set password'); setBusy(false); }
  }

  if (!email || !token) return <Shell title="Link not valid"><p className="text-center text-navy-600">This password link is incomplete. Open the link from your email again or <Link className="text-gold-700 underline" href="/forgot-password">request a new one</Link>.</p></Shell>;

  return (
    <div className="bg-sky-fade px-4 py-14 sm:py-20">
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="bg-navy-900 px-6 py-8 text-center text-white">
          <img src="/logo-ring.svg" alt="" aria-hidden className="mx-auto mb-3 h-14 w-auto" />
          <p className="font-serif text-2xl tracking-[0.25em]">SOLARA <span className="text-gold-400">GLOBAL</span></p>
          <p className="mt-1 text-[11px] tracking-[0.25em] text-gold-300">GLOBAL VISION. AMERICAN OPPORTUNITIES.</p>
        </div>
        <div className="px-6 py-8 sm:px-9">
          {investorId ? (
            <>
              <h1 className="text-center font-serif text-3xl text-navy-900">Welcome to Solara Global</h1>
              <p className="mt-2 text-center font-semibold text-green-700">Registration Confirmed ✓</p>
              <p className="mt-5 text-navy-700"><strong>Dear Investor,</strong></p>
              <p className="mt-2 text-sm leading-relaxed text-navy-700">Thank you for choosing Solara Global. We are pleased to confirm that your investor account has been successfully created.</p>
              <div className="mt-5 rounded-xl border border-gold-400/60 bg-gold-50 px-5 py-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-navy-500">Your unique investor ID</p>
                <p className="mt-1 font-mono text-2xl font-semibold text-navy-900">{investorId}</p>
                <p className="mt-1 text-xs text-navy-500">Please keep this ID for all future transactions and communications.</p>
              </div>
            </>
          ) : (
            <h1 className="text-center font-serif text-3xl text-navy-900">Create your password</h1>
          )}
          <h2 className="mt-7 font-semibold text-navy-900">Complete Your Account Setup</h2>
          <p className="mt-1 text-sm text-navy-600">Please create and confirm your password to activate your account.</p>
          <p className="mt-1 break-all text-xs text-navy-400">{email}</p>
          <form onSubmit={submit} className="mt-5 space-y-5">
            <div><label className="label" htmlFor="pw">Choose Password</label><PasswordInput id="pw" autoComplete="new-password" value={password} onChange={setPassword} /><PasswordRules password={password} /></div>
            <div><label className="label" htmlFor="pw2">Confirm Password</label><PasswordInput id="pw2" autoComplete="new-password" value={confirm} onChange={setConfirm} /></div>
            {error && <ErrorBox message={error} />}
            <button className="btn btn-gold w-full" disabled={busy}>{busy ? 'Saving…' : 'ACTIVATE MY ACCOUNT →'}</button>
          </form>
          <p className="mt-6 text-sm text-navy-600">We look forward to being part of your investment journey.</p>
          <p className="mt-3 text-sm text-navy-700">Best regards,<br /><strong>Solara Global Team</strong></p>
        </div>
        <div className="bg-navy-50 px-6 py-3 text-center text-xs text-navy-500">SOLARA GLOBAL | United States of America</div>
      </div>
    </div>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await api('/auth/forgot-password', { body: { email } }); setSent(true); } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong'); }
    setBusy(false);
  }

  return (
    <Shell title="Reset password" subtitle="We will email you a secure link">
      {sent ? (
        <p className="text-center text-navy-600">If an account exists for <strong>{email}</strong>, a reset link is on its way. It is valid for 1 hour.</p>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {error && <ErrorBox message={error} />}
          <button className="btn btn-gold w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <p className="text-center text-sm"><Link href="/login" className="text-gold-700 hover:underline">Back to login</Link></p>
        </form>
      )}
    </Shell>
  );
}
