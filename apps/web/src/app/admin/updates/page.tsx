'use client';
import { useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

export default function PostUpdates() {
  const { data, error, loading, reload } = useApi<{ items: { id: string; title: string; body: string; createdAt: string }[] }>('/portal/updates');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function post(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try { await api('/admin/updates', { body: { title, body } }); setTitle(''); setBody(''); reload(); } catch (x) { setErr(x instanceof Error ? x.message : 'Could not post update'); }
    setBusy(false);
  }
  async function remove(id: string) {
    if (!confirm('Delete this update?')) return;
    await api(`/admin/updates/${id}`, { method: 'DELETE' }).catch(() => null);
    reload();
  }

  return (
    <>
      <PageHeader title="Post Updates" subtitle="Updates are private and visible to signed-in investors only." />
      <form onSubmit={post} className="card mb-10 max-w-3xl space-y-4">
        <div><label className="label">Title</label><input className="input" required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label className="label">Message</label><textarea className="input" rows={6} required minLength={5} value={body} onChange={(e) => setBody(e.target.value)} /></div>
        {err && <ErrorBox message={err} />}
        <button className="btn btn-gold" disabled={busy}><Send size={16} /> {busy ? 'Posting…' : 'Publish update'}</button>
      </form>

      <h2 className="mb-4 font-serif text-2xl text-navy-900">Published updates</h2>
      {loading ? <Loading /> : error || !data ? <ErrorBox message={error ?? 'Could not load updates'} /> : data.items.length === 0 ? <Empty title="Nothing posted yet" /> : (
        <div className="max-w-3xl space-y-4">
          {data.items.map((u) => (
            <article key={u.id} className="card flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-navy-400">{date(u.createdAt)}</p>
                <h3 className="font-serif text-2xl text-navy-900">{u.title}</h3>
                <p className="mt-2 whitespace-pre-line text-sm text-navy-600">{u.body}</p>
              </div>
              <button onClick={() => remove(u.id)} className="btn btn-outline-dark btn-sm !text-red-600" aria-label="Delete update"><Trash2 size={14} /></button>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
