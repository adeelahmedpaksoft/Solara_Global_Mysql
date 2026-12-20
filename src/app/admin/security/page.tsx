'use client';
import { useApi } from '@/lib/use-api';
import { dateTime } from '@/lib/format';
import { ErrorBox, Loading, PageHeader, StatCard } from '@/components/ui';

interface Sec { stats: { failed24h: number; success24h: number; locked: number; suspended: number }; logs: { id: string; action: string; actorEmail: string | null; ip: string | null; meta: Record<string, unknown> | null; createdAt: string }[] }
const danger = new Set(['login_failed', 'account_locked']);

export default function Security() {
  const { data, error, loading } = useApi<Sec>('/admin/security');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load security data'} />;
  return (
    <>
      <PageHeader title="Security Monitoring" subtitle="Sign-ins, lockouts and admin actions. Showing the 1000 most recent events." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Successful logins (24h)" value={data.stats.success24h} />
        <StatCard label="Failed logins (24h)" value={data.stats.failed24h} />
        <StatCard label="Locked accounts" value={data.stats.locked} />
        <StatCard label="Suspended investors" value={data.stats.suspended} />
      </div>
      <div className="table-wrap mt-10 max-h-[70vh] overflow-y-auto">
        <table className="table min-w-[720px]">
          <thead><tr><th>Time</th><th>Event</th><th>Account</th><th>IP</th><th>Details</th></tr></thead>
          <tbody>
            {data.logs.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap">{dateTime(l.createdAt)}</td>
                <td><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${danger.has(l.action) ? 'bg-red-50 text-red-700' : 'bg-navy-50 text-navy-700'}`}>{l.action.replace(/_/g, ' ')}</span></td>
                <td>{l.actorEmail ?? '—'}</td>
                <td className="font-mono text-xs">{l.ip ?? '—'}</td>
                <td className="max-w-xs truncate text-xs text-navy-500">{l.meta && Object.keys(l.meta).length ? JSON.stringify(l.meta) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
