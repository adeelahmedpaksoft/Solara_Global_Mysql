'use client';
import { useApi } from '@/lib/use-api';
import { Empty, ErrorBox, FileList, type FileItem, Loading, PageHeader } from '@/components/ui';

export default function SignedAgreements() {
  const { data, error, loading } = useApi<{ items: FileItem[] }>('/portal/agreements');
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox message={error ?? 'Could not load files'} />;
  return (
    <>
      <PageHeader title="Signed Agreements" subtitle="Your investment agreements, generated and stored at checkout." />
      {data.items.length === 0 ? <Empty title="No agreements yet" /> : <FileList items={data.items} kind="document" />}
    </>
  );
}
