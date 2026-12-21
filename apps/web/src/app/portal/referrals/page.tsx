'use client';
import { useState } from 'react';
import { Check, Copy, DollarSign } from 'lucide-react';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { T } from '@/components/T';
import { Money } from '@/components/Money';
import { Badge, Empty, ErrorBox, Loading, PageHeader, StatCard } from '@/components/ui';

interface Ref {
  code: string | null; link: string | null; total: number; confirmed: number; bonus: number; earned: number; paidOut: number;
  items: { id: string; name: string; status: string; createdAt: string; bonusStatus: 'not_yet' | 'earned' | 'paid'; bonusPaidAt: string | null; bonusMethod?: 'account' | 'zelle' | 'crypto' | 'other' | null }[];
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-outline-dark btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* ignore */ } }}>
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? 'Copied' : label}
    </button>
  );
}

export default function Referrals() {
  const { data, error, loading } = useApi<Ref>('/portal/referral');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load your referral program'} />;
  return (
    <>
      <PageHeader title="$30 Referral Program" subtitle="Share your personal code. Clients who join with it appear below." />
      <p className="mb-5 flex items-start gap-3 rounded-2xl border border-gold-400/50 bg-gold-50 px-5 py-4 text-sm text-navy-800">
        <DollarSign size={18} className="mt-0.5 shrink-0 text-gold-700" />
        <span><strong><T>Note:</T></strong> <T>Get $30 credited to your account, or sent by Zelle or crypto transfer, for every active investor you refer.</T></span>
      </p>
      <div className="card flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-gold-50 text-gold-700"><DollarSign size={26} /></span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-400"><T>Your referral code</T></p>
            <p className="font-mono text-3xl font-semibold text-navy-900">{data.code ?? '—'}</p>
          </div>
        </div>
        {data.code && <CopyButton text={data.code} label="Copy code" />}
      </div>
      {data.link && (
        <div className="card mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-400"><T>Your referral link</T></p>
          <p className="mt-2 break-all text-sm text-navy-700">{data.link}</p>
          <div className="mt-4"><CopyButton text={data.link} label="Copy link" /></div>
        </div>
      )}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clients referred" value={data.total} />
        <StatCard label="Payments confirmed" value={data.confirmed} />
        <StatCard label="Bonus earned" value={<Money v={data.earned} />} />
        <StatCard label="Bonus paid to you" value={<Money v={data.paidOut} />} />
      </div>
      <h2 className="mb-4 mt-10 font-serif text-2xl text-navy-900"><T>Referral portal</T></h2>
      {data.items.length === 0 ? <Empty title="No referrals yet" text="When someone invests using your code or link, they appear here." /> : (
        <div className="table-wrap">
          <table className="table min-w-[560px]">
            <thead><tr><th>Client</th><th>Date</th><th>Investment payment</th><th>Your $30 bonus</th></tr></thead>
            <tbody>{data.items.map((r) => (
              <tr key={r.id}>
                <td className="font-medium text-navy-900">{r.name}</td>
                <td>{date(r.createdAt)}</td>
                <td><Badge>{r.status}</Badge></td>
                <td>
                  {r.bonusStatus === 'paid' ? <span className="font-medium text-emerald-700">{r.bonusMethod === 'account' ? 'Credited to your account' : r.bonusMethod === 'zelle' ? 'Paid by Zelle' : r.bonusMethod === 'crypto' ? 'Paid by crypto' : 'Paid'}{r.bonusPaidAt ? ` · ${date(r.bonusPaidAt)}` : ''}</span>
                    : r.bonusStatus === 'earned' ? <span className="font-medium text-amber-700">Earned · being paid out</span>
                    : <span className="text-navy-400">Not yet earned</span>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
