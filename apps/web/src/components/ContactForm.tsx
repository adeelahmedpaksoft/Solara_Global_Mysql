'use client';
import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { ErrorBox } from './ui';

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState('sending');
    setError('');
    try {
      await api('/contact', { body: Object.fromEntries(f) });
      setState('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message');
      setState('idle');
    }
  }

  if (state === 'sent')
    return (
      <div className="py-10 text-center">
        <CheckCircle2 className="mx-auto text-emerald-600" size={44} />
        <h2 className="mt-4 font-serif text-3xl text-navy-900">Message sent</h2>
        <p className="mt-2 text-navy-600">Thank you. We will get back to you soon.</p>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Full name</label><input id="name" name="name" required className="input" /></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="input" /></div>
      </div>
      <div><label className="label" htmlFor="subject">Subject</label><input id="subject" name="subject" className="input" /></div>
      <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" rows={6} required minLength={10} className="input" /></div>
      {error && <ErrorBox message={error} />}
      <button className="btn btn-gold" disabled={state === 'sending'}>
        <Send size={16} /> {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
