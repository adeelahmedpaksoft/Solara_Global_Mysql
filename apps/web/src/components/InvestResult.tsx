'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Money } from '@/components/Money';
import { PaymentInstructions, type Instructions } from './PaymentInstructions';

interface Status { status: 'pending' | 'paid' | 'failed' | 'refunded'; reference: string; amount: number; currency: string; method: string | null; instructions?: Instructions | null }

/** /invest/success?ref=SG-… shown right after the investor submits the checkout. */
export function InvestSuccess() {
  const ref = useSearchParams().get('ref') ?? '';
  const [data, setData] = useState<Status | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ref) { setError('No investment reference was provided.'); return; }
    api<Status>(`/checkout/status?ref=${encodeURIComponent(ref)}`).then(setData).catch((e) => setError(e instanceof Error ? e.message : 'Could not load your investment'));
  }, [ref]);

  return (
    <div className="container-x flex min-h-[60vh] items-center justify-center py-20">
      <div className={`card text-center !p-10 ${data?.instructions && data.instructions.kind !== 'p2p' ? 'max-w-3xl' : 'max-w-xl'}`}>
        {error ? (
          <><XCircle className="mx-auto text-red-500" size={52} /><h1 className="mt-4 font-serif text-4xl text-navy-900">We could not find your investment</h1><p className="mt-3 text-navy-600">{error}</p></>
        ) : !data ? (
          <><Loader2 className="mx-auto animate-spin text-gold-600" size={44} /><p className="mt-4 text-navy-600">Loading your investment…</p></>
        ) : (
          <>
            <CheckCircle2 className="mx-auto text-emerald-600" size={56} />
            <h1 className="mt-4 font-serif text-4xl text-navy-900">Thank you for investing</h1>
            <p className="mt-3 text-navy-600">We have registered your investment of <strong><Money v={data.amount} currency={data.currency} /></strong> (reference <strong>{data.reference}</strong>).</p>
            {data.status === 'paid' ? (
              <p className="mt-3 text-navy-600">Your payment has been confirmed.</p>
            ) : (
              <>
                {data.instructions && <PaymentInstructions data={data.instructions} />}
                <ul className="mt-7 space-y-2 text-left text-sm text-navy-600">
                  <li className="rounded-xl bg-navy-50 px-4 py-3">Your account is processing and has limited access until your payment is confirmed.</li>
                  <li className="rounded-xl bg-navy-50 px-4 py-3">Payment instructions will also be sent to your email.</li>
                  {data.instructions?.kind === 'crypto' && <li className="rounded-xl bg-navy-50 px-4 py-3">You will receive a confirmation email once your payment has been received and verified.</li>}
                </ul>
              </>
            )}
            <p className="mt-5 text-navy-600"><strong>Check your email</strong> for a secure link to create your password and sign in to your investor portal.</p>
            <Link href="/login" className="btn btn-gold mt-7">Go to Investor login</Link>
          </>
        )}
      </div>
    </div>
  );
}
