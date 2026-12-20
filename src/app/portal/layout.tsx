import type { Metadata } from 'next';
import { DashboardShell } from '@/components/DashboardShell';

export const metadata: Metadata = { title: 'Investor Portal', robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DashboardShell area="portal">{children}</DashboardShell>;
}
