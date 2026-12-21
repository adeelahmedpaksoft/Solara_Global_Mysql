'use client';
import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import { Empty, ErrorBox, FileList, type FileItem, Loading, PageHeader } from '@/components/ui';

export default function UploadReports() {
  const reports = useApi<{ items: FileItem[] }>('/portal/reports');
  const docs = useApi<{ items: (FileItem & { visibleTo: string })[] }>('/admin/documents');
  const investors = useApi<{ items: { id: string; name: string; email: string }[] }>('/admin/investors');
  const [busy, setBusy] = useState<'report' | 'doc' | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const repForm = useRef<HTMLFormElement>(null);
  const docForm = useRef<HTMLFormElement>(null);

  async function send(e: React.FormEvent<HTMLFormElement>, kind: 'report' | 'doc') {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (kind === 'doc' && !form.get('userId')) form.delete('userId');
    setBusy(kind);
    setMsg(null);
    try {
      await api(kind === 'report' ? '/admin/reports' : '/admin/documents', { form });
      setMsg({ ok: true, text: kind === 'report' ? 'Report uploaded. Investors can see it now.' : 'Document uploaded. It now shows under Documents in the investor portal.' });
      (kind === 'report' ? repForm : docForm).current?.reset();
      reports.reload();
      docs.reload();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Upload failed' });
    }
    setBusy(null);
  }

  async function remove(f: FileItem) {
    if (!confirm(`Delete “${f.title}”?`)) return;
    await api(`/admin/reports/${f.id}`, { method: 'DELETE' }).catch(() => null);
    reports.reload();
  }

  async function removeDoc(f: FileItem) {
    if (!confirm(`Delete “${f.title}”? Investors will no longer see it.`)) return;
    await api(`/admin/documents/${f.id}`, { method: 'DELETE' }).catch(() => null);
    docs.reload();
  }

  return (
    <>
      <PageHeader title="Upload Reports" subtitle="Quarterly reports appear instantly in every investor’s portal." />
      {msg && <div className="mb-6">{msg.ok ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg.text}</div> : <ErrorBox message={msg.text} />}</div>}

      <div className="grid gap-6 xl:grid-cols-2">
        <form ref={repForm} onSubmit={(e) => send(e, 'report')} className="card space-y-4">
          <h2 className="font-serif text-2xl text-navy-900">New quarterly report</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Title</label><input name="title" required className="input" placeholder="Quarterly Report Q2 2026" /></div>
            <div><label className="label">Period</label><input name="period" className="input" placeholder="Q2 2026" /></div>
          </div>
          <div><label className="label">File (PDF recommended, max 25 MB)</label><input name="file" type="file" required accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg" className="input !p-2.5" /></div>
          <button className="btn btn-gold" disabled={busy === 'report'}><Upload size={16} /> {busy === 'report' ? 'Uploading…' : 'Upload report'}</button>
        </form>

        <form ref={docForm} onSubmit={(e) => send(e, 'doc')} className="card space-y-4">
          <h2 className="font-serif text-2xl text-navy-900">New document</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Title</label><input name="title" required className="input" /></div>
            <div><label className="label">Category</label><input name="category" className="input" placeholder="Statement, Notice…" /></div>
          </div>
          <div>
            <label className="label">Visible to</label>
            <select name="userId" className="input" defaultValue="">
              <option value="">All investors</option>
              {investors.data?.items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.email})</option>)}
            </select>
          </div>
          <div><label className="label">File</label><input name="file" type="file" required className="input !p-2.5" /></div>
          <button className="btn btn-navy" disabled={busy === 'doc'}><Upload size={16} /> {busy === 'doc' ? 'Uploading…' : 'Upload document'}</button>
        </form>
      </div>

      <h2 className="mb-4 mt-12 font-serif text-2xl text-navy-900">Published reports</h2>
      {reports.loading ? <Loading /> : !reports.data ? <ErrorBox message={reports.error ?? 'Could not load reports'} /> : reports.data.items.length === 0 ? <Empty title="No reports yet" /> : (
        <FileList items={reports.data.items} kind="report" action={(f) => <button onClick={() => remove(f)} className="btn btn-outline-dark btn-sm !text-red-600" aria-label="Delete"><Trash2 size={14} /></button>} />
      )}

      <h2 className="mb-4 mt-12 font-serif text-2xl text-navy-900">Published documents</h2>
      {docs.loading ? <Loading /> : !docs.data ? <ErrorBox message={docs.error ?? 'Could not load documents'} /> : docs.data.items.length === 0 ? <Empty title="No documents yet" /> : (
        <FileList items={docs.data.items.map((d) => ({ ...d, category: `${d.category ?? 'General'} · for ${d.visibleTo}` }))} kind="document" action={(f) => <button onClick={() => removeDoc(f)} className="btn btn-outline-dark btn-sm !text-red-600" aria-label="Delete"><Trash2 size={14} /></button>} />
      )}
    </>
  );
}
