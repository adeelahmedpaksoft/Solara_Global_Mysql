'use client';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '@/lib/api';
import { ErrorBox } from './ui';

/** "Contact us" pop-up of the investor portal: subject + question, sent straight to customer service. */
export function ContactSupportModal({ onClose }: { onClose: () => void }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try { await api('/portal/support', { body: { subject, message } }); setSent(true); } catch (err) { setError(err instanceof Error ? err.message : 'Could not send your message'); }
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Contact us" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-7 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-serif text-3xl text-navy-900">Contact us</h2>
            <p className="mt-1 text-sm text-navy-500">Your message goes straight to our customer service team.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full text-navy-400 hover:bg-navy-50"><X size={18} /></button>
        </div>
        {sent ? (
          <div className="mt-6 space-y-4 text-center">
            <p className="rounded-xl bg-emerald-50 px-4 py-4 text-sm text-emerald-800">Thank you. Your message was sent and our team will reply to your email address soon.</p>
            <button onClick={onClose} className="btn btn-navy">Close</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label className="label" htmlFor="cs-subject">Subject</label><input id="cs-subject" required minLength={3} maxLength={150} className="input" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
            <div><label className="label" htmlFor="cs-message">Your question</label><textarea id="cs-message" required minLength={10} maxLength={5000} rows={6} className="input" value={message} onChange={(e) => setMessage(e.target.value)} /></div>
            {error && <ErrorBox message={error} />}
            <button className="btn btn-gold w-full" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
