'use client';
import { useApi } from '@/lib/use-api';
import { Empty, ErrorBox, FileList, type FileItem, Loading, PageHeader } from '@/components/ui';

export default function Documents() {
  const { data, error, loading } = useApi<{ items: FileItem[] }>('/portal/documents');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load documents'} />;
  return (
    <>
      <PageHeader title="Documents" subtitle="Statements, notices and other files shared with you by the team." />
      {data.items.length === 0 ? <Empty title="No documents yet" text="Documents shared with you will appear here." /> : <FileList items={data.items} kind="document" />}
    </>
  );
}
