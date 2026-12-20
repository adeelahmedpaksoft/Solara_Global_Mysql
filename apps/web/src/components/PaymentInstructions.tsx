'use client';
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy } from 'lucide-react';

export interface Row { label: string; value: string }
export interface Coin { id: string; name: string; symbol: string; network: string; address: string }
export type Instructions =
  | { kind: 'wire'; sections: { title: string; rows: Row[] }[] }
  | { kind: 'crypto'; coins: Coin[] }
  | { kind: 'p2p'; brand: 'zelle' | 'paypal'; title: string; rows: Row[] };

/** Account numbers, addresses and e-mails must never be machine-translated: they are always notranslate. */
const NT = { translate: 'no' as const, className: 'notranslate' };

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }).catch(() => {});
      }}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-navy-100 text-navy-500 transition hover:border-gold-400 hover:text-gold-600"
    >
      {done ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
    </button>
  );
}

const COIN_STYLE: Record<string, { bg: string; glyph: string }> = {
  usdt: { bg: '#26a17b', glyph: '₮' },
  eth: { bg: '#627eea', glyph: 'Ξ' },
  btc: { bg: '#f7931a', glyph: '₿' },
  usdc: { bg: '#2775ca', glyph: '$' },
};

function BulletRows({ rows }: { rows: Row[] }) {
  return (
    <ul className="mt-5 space-y-2 text-left text-navy-700">
      {rows.map((r) => (
        <li key={r.label} className="flex gap-2">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
          <span><span className="font-semibold text-navy-900">{r.label}:</span> <span {...NT}>{r.value}</span></span>
        </li>
      ))}
    </ul>
  );
}

export function PaymentInstructions({ data }: { data: Instructions }) {
  if (data.kind === 'p2p') {
    const zelle = data.brand === 'zelle';
    return (
      <div className="mt-8 text-left">
        <div className="flex items-center gap-4">
          <span {...NT} className="notranslate grid h-14 min-w-[84px] place-items-center rounded-xl px-3 text-xl font-bold italic text-white" style={{ background: zelle ? '#6d1ed4' : '#003087' }}>
            {zelle ? 'Zelle' : 'PayPal'}
          </span>
          <h2 className="font-serif text-2xl text-navy-900"><span {...NT}>{data.title}</span></h2>
        </div>
        <BulletRows rows={data.rows} />
      </div>
    );
  }

  if (data.kind === 'wire') {
    return (
      <div className="mt-8 space-y-6 text-left">
        {data.sections.map((s) => (
          <section key={s.title} className="rounded-2xl border border-navy-100 bg-navy-50/50 p-5">
            <h2 className="font-serif text-xl text-navy-900">{s.title}</h2>
            <dl className="mt-3 divide-y divide-navy-100 text-sm">
              {s.rows.map((r) => (
                <div key={r.label} className="grid gap-1 py-2.5 sm:grid-cols-[190px_1fr]">
                  <dt className="font-semibold text-navy-500">{r.label}</dt>
                  <dd className="flex items-start justify-between gap-3 font-medium text-navy-900">
                    <span {...NT} className="notranslate break-words">{r.value}</span>
                    <CopyButton text={r.value} label={`Copy ${r.label}`} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-8 text-left">
      <p className="mx-auto w-fit rounded-full bg-gold-100 px-5 py-2 text-center text-sm font-semibold text-gold-700">Complete Your Payment Using Cryptocurrency</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {data.coins.map((c) => {
          const st = COIN_STYLE[c.id] ?? { bg: '#334155', glyph: '•' };
          return (
            <div key={c.id} className="rounded-2xl border border-navy-100 bg-white p-4">
              <div className="flex items-center gap-3">
                <span translate="no" className="notranslate grid h-9 w-9 place-items-center rounded-full text-lg font-bold text-white" style={{ background: st.bg }}>{st.glyph}</span>
                <div>
                  <p className="font-semibold text-navy-900"><span {...NT}>{c.name} ({c.symbol})</span></p>
                  <p className="text-xs text-navy-500">Network: <span {...NT}>{c.network}</span></p>
                </div>
              </div>
              <div className="mt-4 grid place-items-center rounded-xl bg-white p-2">
                <QRCodeSVG value={c.address} size={132} level="M" marginSize={1} />
              </div>
              <div className="mt-3 flex items-start justify-between gap-2 rounded-lg bg-navy-50 px-3 py-2">
                <span {...NT} className="notranslate break-all text-xs font-medium text-navy-800">{c.address}</span>
                <CopyButton text={c.address} label={`Copy ${c.symbol} address`} />
              </div>
            </div>
          );
        })}
      </div>
      <ol className="mt-6 grid gap-2 text-sm text-navy-700 sm:grid-cols-3">
        {['Select your cryptocurrency.', 'Scan the QR code or copy the wallet address.', 'Complete your payment using the correct network.'].map((t, i) => (
          <li key={t} className="flex gap-2 rounded-xl bg-navy-50 p-3"><span className="font-bold text-gold-600">{i + 1}</span><span>{t}</span></li>
        ))}
      </ol>
    </div>
  );
}
