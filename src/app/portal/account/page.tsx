'use client';
import { AccountPanel } from '@/components/AccountPanel';
import { PageHeader } from '@/components/ui';

export default function Page() {
  return (
    <>
      <PageHeader title="My Account" subtitle="Update your details and change your password." />
      <AccountPanel />
    </>
  );
}
