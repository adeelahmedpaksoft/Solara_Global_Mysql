import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SetPasswordForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Create password' };

export default function Page() {
  return (
    <Suspense>
      <SetPasswordForm />
    </Suspense>
  );
}
