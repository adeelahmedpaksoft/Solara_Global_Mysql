import Link from 'next/link';
import { T } from './T';
import { Loader2 } from 'lucide-react';
import { bytes, date, statusLabel } from '@/lib/format';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-navy-500">
      <Loader2 className="animate-spin" size={18} /> {label}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>;
}

export function Empty({ title, text, cta }: { title: string; text?: string; cta?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl border border-dashed border-navy-200 bg-white px-6 py-12 text-center">
      <p className="font-serif text-2xl text-navy-800"><T>{title}</T></p>
      {text && <p className="mx-auto mt-2 max-w-md text-sm text-navy-500">{text}</p>}
      {cta && (
        <Link href={cta.href} className="btn btn-gold btn-sm mt-5">
          {cta.label}
        </Link>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-medium text-navy-900 sm:text-4xl"><T>{title}</T></h1>
        {subtitle && <p className="mt-1 text-sm text-navy-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-semibold uppercase tracking-wider text-navy-400"><T>{label}</T></p>
      <p className="mt-2 font-serif text-4xl text-navy-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-navy-400">{hint}</p>}
    </div>
  );
}

const tones: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700',
  active: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  processing: 'bg-amber-50 text-amber-700',
  failed: 'bg-red-50 text-red-700',
  suspended: 'bg-red-50 text-red-700',
  refunded: 'bg-navy-50 text-navy-600',
};
export function Badge({ children }: { children: string }) {
  const label = statusLabel(children);
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium capitalize ${tones[label] ?? 'bg-navy-50 text-navy-600'}`}>{label}</span>;
}

export interface FileItem {
  id: string;
  title: string;
  category?: string | null;
  period?: string | null;
  size: number;
  fileName?: string | null;
  createdAt: string;
}

/** List of downloadable files. kind = report | document (maps to /api/files/:kind/:id) */
export function FileList({ items, kind, action }: { items: FileItem[]; kind: 'report' | 'document'; action?: (f: FileItem) => React.ReactNode }) {
  return (
    <ul className="divide-y divide-navy-100/70 overflow-hidden rounded-2xl border border-navy-100/70 bg-white">
      {items.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <p className="truncate font-medium text-navy-900">{f.title}</p>
            <p className="text-xs text-navy-400">
              {[f.period ?? f.category, date(f.createdAt), bytes(f.size)].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {action?.(f)}
            <a href={`/api/files/${kind}/${f.id}`} className="btn btn-outline-dark btn-sm">
              Download
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
