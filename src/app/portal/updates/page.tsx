'use client';
import { useApi } from '@/lib/use-api';
import { date } from '@/lib/format';
import { Empty, ErrorBox, Loading, PageHeader } from '@/components/ui';

export default function Updates() {
  const { data, error, loading } = useApi<{ items: { id: string; title: string; body: string; createdAt: string }[] }>('/portal/updates');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load updates'} />;
  return (
    <>
      <PageHeader title="Project Updates" subtitle="Private news from the project team, visible to investors only." />
      {data.items.length === 0 ? <Empty title="No updates yet" text="We will post news and milestones here." /> : (
        <div className="max-w-3xl space-y-5">
          {data.items.map((u) => (
            <article key={u.id} className="card">
              <p className="text-xs font-medium uppercase tracking-wider text-gold-700">{date(u.createdAt)}</p>
              <h2 className="mt-1 font-serif text-3xl text-navy-900">{u.title}</h2>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-navy-600">{u.body}</p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
