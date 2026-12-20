'use client';
import { useApi } from '@/lib/use-api';
import { Empty, ErrorBox, FileList, type FileItem, Loading, PageHeader } from '@/components/ui';

export default function Reports() {
  const { data, error, loading } = useApi<{ items: FileItem[] }>('/portal/reports');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load reports'} />;
  return (
    <>
      <PageHeader title="Quarterly Reports" subtitle="Download every report published by the team." />
      {data.items.length === 0 ? <Empty title="No reports yet" text="Quarterly reports will appear here once published." /> : <FileList items={data.items} kind="report" />}
    </>
  );
}
