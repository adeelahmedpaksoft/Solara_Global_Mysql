import type { Metadata } from 'next';
import { Suspense } from 'react';
import { InvestSuccess } from '@/components/InvestResult';

export const metadata: Metadata = { title: 'Investment received' };

export default function SuccessPage() {
  return <Suspense><InvestSuccess /></Suspense>;
}
