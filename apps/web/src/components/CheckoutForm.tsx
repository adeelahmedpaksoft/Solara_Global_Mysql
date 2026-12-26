'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Bitcoin, Landmark, Lock, Smartphone } from 'lucide-react';
import { T } from './T';
import { api, ApiError } from '@/lib/api';
import { money } from '@/lib/format';
import { Live, Money } from '@/components/Money';
import { ErrorBox } from './ui';

interface Plan { id: string; months: number; percentage: number }
interface Method { id: string; label: string }
interface Config { minInvestment: number; currency: string; plans: Plan[]; paymentMethods: Method[] }

// Quick-pick amounts (only those at or above the minimum investment are shown).
const PRESETS = [307, 500, 1000, 5000, 10000, 25000, 50000];

const METHOD_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  bank_wire: Landmark,
  crypto: Bitcoin,
  zelle: Smartphone,
};

const empty = { fullName: '', email: '', phone: '', country: '', address: '' };
type InvKey = keyof typeof empty;

function Field({ id, label, type = 'text', autoComplete, value, onChange, error }: { id: InvKey; label: string; type?: string; autoComplete?: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div data-error={Boolean(error)}>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} type={type} autoComplete={autoComplete} className="input" value={value} onChange={(e) => onChange(e.target.value)} />
      {error && <p className="field-error"><Live>{error}</Live></p>}
    </div>
  );
}

function CheckRow({ checked, onChange, error, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; children: React.ReactNode }) {
  return (
    <div data-error={Boolean(error)}>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-navy-700">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[#B98C34]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>{children}</span>
      </label>
      {error && <p className="field-error ml-7"><Live>{error}</Live></p>}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card !p-7">
      <h2 className="flex items-center gap-3 font-serif text-3xl text-navy-900">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-800 font-sans text-sm font-semibold text-gold-300">{n}</span>
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function CheckoutForm() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [amount, setAmount] = useState('');
  const [planId, setPlanId] = useState('');
  const [methodId, setMethodId] = useState('');
  const [referral, setReferral] = useState('');
  const [inv, setInv] = useState(empty);
  const [legal, setLegal] = useState({ agreement: false, ageAuthority: false, age18: false, risk: false, accuracy: false, signatureName: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api<Config>('/checkout/config').then((c) => {
      // Safety: if the API is an older version (no plans / payment methods yet) show a message instead of crashing.
      if (!Array.isArray(c.plans) || !Array.isArray(c.paymentMethods)) {
        setServerError('The server is being updated. Please try again in a few minutes.');
        return;
      }
      setCfg(c);
      setAmount(String(c.minInvestment));
      setPlanId(c.plans[1]?.id ?? c.plans[0]?.id ?? '');
    }).catch(() => setServerError('Could not reach the server. Please try again shortly.'));
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) setReferral(ref.toUpperCase());
  }, []);

  const amountNum = Number(amount.replace(/[^\d]/g, '')) || 0;
  const currency = cfg?.currency ?? 'usd';
  const min = cfg?.minInvestment ?? 307;
  const plan = cfg?.plans.find((p) => p.id === planId);
  const method = cfg?.paymentMethods.find((m) => m.id === methodId);
  const totalReturn = plan && amountNum ? Math.round(amountNum * (1 + plan.percentage / 100) * 100) / 100 : 0;

  const clientErrors = useMemo(() => {
    const e: Record<string, string> = {};
    if (amountNum < min) e.amount = `The minimum investment is ${money(min, currency)}`;
    if (!planId) e.plan = 'Choose an investment plan';
    if (inv.fullName.trim().length < 2) e['investor.fullName'] = 'Full name is required';
    if (!/^\S+@\S+\.\S+$/.test(inv.email)) e['investor.email'] = 'Enter a valid email address';
    if (inv.phone.trim().length < 5) e['investor.phone'] = 'Phone number is required';
    if (inv.country.trim().length < 2) e['investor.country'] = 'Country is required';
    if (inv.address.trim().length < 5) e['investor.address'] = 'Address is required';
    if (!legal.agreement) e['legal.agreement'] = 'You must accept the Investment Agreement';
    if (!legal.ageAuthority) e['legal.ageAuthority'] = 'You must accept the Age and Authority Acknowledgment Clause';
    if (!legal.age18) e['legal.age18'] = 'You must confirm that you are 18 years of age or older';
    if (!legal.risk) e['legal.risk'] = 'You must accept the Risk Disclosure';
    if (!legal.accuracy) e['legal.accuracy'] = 'Please confirm your information is accurate';
    if (!legal.signatureName.trim() || legal.signatureName.trim().toLowerCase() !== inv.fullName.trim().toLowerCase())
      e['legal.signatureName'] = 'Type your full name exactly as entered above to sign';
    if (!methodId) e.paymentMethod = 'Choose a payment method';
    return e;
  }, [amountNum, min, currency, planId, methodId, inv, legal]);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerError('');
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      document.querySelector('[data-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const r = await api<{ url: string }>('/checkout', {
        body: { amount: amountNum, planId, paymentMethod: methodId, referralCode: referral.trim() || undefined, investor: inv, legal },
      });
      window.location.href = r.url;
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) setErrors(Object.fromEntries(err.details.map((d) => [d.path, d.message])));
      setServerError(err instanceof Error ? err.message : 'Something went wrong');
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="container-x grid gap-8 py-14 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-6">
        <Step n={1} title="Investment amount">
          <div data-error={Boolean(errors.amount)}>
            <div className="flex flex-wrap gap-2">
              {PRESETS.filter((p) => p >= min).map((p) => (
                <button type="button" key={p} onClick={() => setAmount(String(p))} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${amountNum === p ? 'border-gold-500 bg-gold-50 text-gold-800' : 'border-navy-100 text-navy-600 hover:border-gold-400'}`}>
                  <Money v={p} currency={currency} />
                </button>
              ))}
            </div>
            <label className="label mt-5" htmlFor="amount">Or enter an amount ({currency.toUpperCase()})</label>
            <div className="relative">
              <span translate="no" className="notranslate pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy-400">$</span>
              <input id="amount" inputMode="numeric" className="input pl-8 font-serif text-2xl" value={amountNum ? amountNum.toLocaleString('en-US') : ''} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <p className="mt-2 text-xs text-navy-400">Minimum investment: <Money v={min} currency={currency} /></p>
            {errors.amount && <p className="field-error"><Live>{errors.amount}</Live></p>}
          </div>
        </Step>

        {/* NEW white square, labelled 2: pick the percentage / plan. Longer investment = bigger return. */}
        <Step n={2} title="Investment plan">
          <div data-error={Boolean(errors.plan)}>
            <p className="mb-4 text-sm text-navy-500">Choose how long you want to invest. The longer the investment, the bigger the return.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {cfg?.plans.map((p) => {
                const on = p.id === planId;
                return (
                  <button type="button" key={p.id} onClick={() => setPlanId(p.id)} aria-pressed={on} className={`rounded-2xl border p-5 text-left transition ${on ? 'border-gold-500 bg-gold-50 ring-2 ring-gold-200' : 'border-navy-100 hover:border-gold-400'}`}>
                    <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">{p.months} months</p>
                    <p className="mt-1 font-serif text-4xl text-navy-900">{p.percentage}%</p>
                    <p className="mt-1 text-xs text-navy-500">total return on your investment</p>
                  </button>
                );
              })}
            </div>
            {errors.plan && <p className="field-error"><Live>{errors.plan}</Live></p>}
          </div>
        </Step>

        <Step n={3} title="Investor details">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="fullName" label="Full legal name" autoComplete="name" value={inv.fullName} onChange={(v) => setInv({ ...inv, fullName: v })} error={errors['investor.fullName']} />
            <Field id="email" label="Email address" type="email" autoComplete="email" value={inv.email} onChange={(v) => setInv({ ...inv, email: v })} error={errors['investor.email']} />
            <Field id="phone" label="Phone / WhatsApp" type="tel" autoComplete="tel" value={inv.phone} onChange={(v) => setInv({ ...inv, phone: v })} error={errors['investor.phone']} />
            <Field id="country" label="Country" autoComplete="country-name" value={inv.country} onChange={(v) => setInv({ ...inv, country: v })} error={errors['investor.country']} />
            <div className="sm:col-span-2"><Field id="address" label="Residential address" autoComplete="street-address" value={inv.address} onChange={(v) => setInv({ ...inv, address: v })} error={errors['investor.address']} /></div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="referral"><T id="checkout.referral">Referral code</T> <span className="font-normal text-navy-400">(optional)</span></label>
              <input id="referral" className="input uppercase" placeholder="SG-XXXXXX" value={referral} onChange={(e) => setReferral(e.target.value.toUpperCase())} />
              {errors.referralCode && <p className="field-error"><Live>{errors.referralCode}</Live></p>}
            </div>
          </div>
          <p className="mt-4 text-xs text-navy-400">Your portal account is created with this email address when you submit your investment. It stays in processing status until your payment is confirmed.</p>
        </Step>

        <Step n={4} title="Legal confirmations">
          <div className="space-y-4">
            <CheckRow checked={legal.agreement} onChange={(v) => setLegal({ ...legal, agreement: v })} error={errors['legal.agreement']}>I have read and accept the <Link href="/legal/agreement" target="_blank" className="font-medium text-gold-700 underline">Investment Agreement</Link></CheckRow>
            <CheckRow checked={legal.ageAuthority} onChange={(v) => setLegal({ ...legal, ageAuthority: v })} error={errors['legal.ageAuthority']}>I have read and accept the <Link href="/legal/age-authority" target="_blank" className="font-medium text-gold-700 underline">Age and Authority Acknowledgment Clause</Link></CheckRow>
            <CheckRow checked={legal.age18} onChange={(v) => setLegal({ ...legal, age18: v })} error={errors['legal.age18']}>I confirm that I am 18 years of age or older (18+).</CheckRow>
            <CheckRow checked={legal.risk} onChange={(v) => setLegal({ ...legal, risk: v })} error={errors['legal.risk']}>I have read and understand the <Link href="/legal/risk" target="_blank" className="font-medium text-gold-700 underline">Risk Disclosure</Link></CheckRow>
            <CheckRow checked={legal.accuracy} onChange={(v) => setLegal({ ...legal, accuracy: v })} error={errors['legal.accuracy']}>I confirm that the information I have provided is accurate and complete.</CheckRow>
            <div data-error={Boolean(errors['legal.signatureName'])} className="rounded-xl bg-navy-50/60 p-4">
              <label className="label" htmlFor="sig">Electronic signature</label>
              <input id="sig" className="input font-serif text-xl italic" placeholder="Type your full name to sign" value={legal.signatureName} onChange={(e) => setLegal({ ...legal, signatureName: e.target.value })} />
              {errors['legal.signatureName'] && <p className="field-error"><Live>{errors['legal.signatureName']}</Live></p>}
              <p className="mt-2 text-xs text-navy-400">Your typed name acts as your signature on the <Link href="/legal/agreement" target="_blank" className="underline">Investment Agreement</Link>, which is saved to your portal.</p>
            </div>
          </div>
        </Step>

        <Step n={5} title="Payment method">
          <div data-error={Boolean(errors.paymentMethod)}>
            <p className="mb-4 text-sm text-navy-500">Choose how you would like to pay. Our team will email you the instructions for your chosen method.</p>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {cfg?.paymentMethods.map((m) => {
                const Icon = METHOD_ICONS[m.id] ?? Landmark;
                const on = m.id === methodId;
                return (
                  <button type="button" role="radio" aria-checked={on} key={m.id} onClick={() => setMethodId(m.id)} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${on ? 'border-gold-500 bg-gold-50 ring-2 ring-gold-200' : 'border-navy-100 hover:border-gold-400'}`}>
                    <Icon className="shrink-0 text-gold-600" size={22} />
                    <span className="font-medium text-navy-900"><T>{m.label}</T></span>
                  </button>
                );
              })}
            </div>
            {errors.paymentMethod && <p className="field-error"><Live>{errors.paymentMethod}</Live></p>}
          </div>
        </Step>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-3xl bg-hero p-8 text-white shadow-card">
          <h2 className="font-serif text-3xl">Summary</h2>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-white/65">Investment</dt><dd>{amountNum ? <Money v={amountNum} currency={currency} /> : <span>—</span>}</dd></div>
            <div className="flex justify-between"><dt className="text-white/65"><T id="summary.plan">Plan</T></dt><dd>{plan ? <Live>{`${plan.months} months · ${plan.percentage}%`}</Live> : <span>—</span>}</dd></div>
            <div className="flex justify-between"><dt className="text-white/65">Payment method</dt><dd>{method ? <T>{method.label}</T> : <span>—</span>}</dd></div>
            <div className="flex justify-between"><dt className="text-white/65">New account fees</dt><dd>None</dd></div>
            <div className="flex justify-between border-t border-white/15 pt-4 text-lg"><dt>Total return</dt><dd className="font-serif text-3xl text-gold-300">{totalReturn ? <Money v={totalReturn} currency={currency} /> : <span>—</span>}</dd></div>
          </dl>
          {serverError && <div className="mt-5"><ErrorBox message={serverError} /></div>}
          <button className="btn btn-gold mt-6 w-full py-3.5 text-base" disabled={submitting || !cfg}>
            <Lock size={16} /> {submitting ? 'Submitting…' : 'Submit my investment'}
          </button>
          <p className="mt-4 text-center text-xs text-white/60">Your account is processing until your payment is confirmed.</p>
        </div>
      </aside>
    </form>
  );
}
