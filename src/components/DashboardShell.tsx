'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CreditCard, DollarSign, LifeBuoy, Download, FileSignature, FileText, FolderOpen, LayoutDashboard, CalendarClock, LogOut, Megaphone, UserCog, UserRound, Menu, PieChart, Receipt, ShieldAlert, Upload, Users, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { IdleLogout } from './IdleLogout';
import { wasTimedOut } from '@/lib/idle';
import { ContactSupportModal } from './ContactSupportModal';
import { Logo } from './Logo';
import { T } from './T';
import { Loading } from './ui';

type Item = { label: string; href: string; Icon: React.ComponentType<{ size?: number }> };

const NAV: Record<'portal' | 'admin', Item[]> = {
  portal: [
    { label: 'Dashboard Overview', href: '/portal', Icon: LayoutDashboard },
    { label: 'Investment Summary', href: '/portal/investments', Icon: PieChart },
    { label: 'Payment History', href: '/portal/payments', Icon: CreditCard },
    { label: 'Project Updates', href: '/portal/updates', Icon: Megaphone },
    { label: 'Quarterly Reports', href: '/portal/reports', Icon: FileText },
    { label: '$30 Referral Program', href: '/portal/referrals', Icon: DollarSign },
    { label: 'Documents', href: '/portal/documents', Icon: FolderOpen },
    { label: 'Signed Agreements', href: '/portal/agreements', Icon: FileSignature },
    { label: 'My Account', href: '/portal/account', Icon: UserRound },
  ],
  admin: [
    { label: 'Overview', href: '/admin', Icon: LayoutDashboard },
    { label: 'Manage Investors', href: '/admin/investors', Icon: Users },
    { label: 'Upload Reports', href: '/admin/reports', Icon: Upload },
    { label: 'Post Updates', href: '/admin/updates', Icon: Megaphone },
    { label: 'View Transactions', href: '/admin/transactions', Icon: Receipt },
    { label: 'Payouts', href: '/admin/payouts', Icon: CalendarClock },
    { label: 'Referrals', href: '/admin/referrals', Icon: DollarSign },
    { label: 'Export Data', href: '/admin/export', Icon: Download },
    { label: 'Security Monitoring', href: '/admin/security', Icon: ShieldAlert },
    { label: 'Admin Team', href: '/admin/team', Icon: UserCog },
    { label: 'My Account', href: '/admin/account', Icon: UserRound },
  ],
};

/** Sign-in guard + sidebar layout shared by the investor portal and the admin panel. */
export function DashboardShell({ area, children }: { area: 'portal' | 'admin'; children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace(wasTimedOut() ? '/login?reason=timeout' : `/login?next=${encodeURIComponent(pathname)}`);
    else if (area === 'admin' && user.role !== 'admin') router.replace('/portal');
  }, [loading, user, area, pathname, router]);

  useEffect(() => setOpen(false), [pathname]);

  if (loading || !user || (area === 'admin' && user.role !== 'admin')) {
    return <div className="grid min-h-screen place-items-center bg-navy-50/40"><Loading label="Checking your session…" /></div>;
  }

  const items = NAV[area];
  const sidebar = (
    <div className="flex h-full flex-col bg-navy-900 text-white">
      <div className="border-b border-white/10 px-6 py-6">
        <Logo className="h-9" />
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-400">{area === 'admin' ? 'Admin panel' : 'Investor portal'}</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {items.map(({ label, href, Icon }) => {
          const active = href === `/${area}` ? pathname === href : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${active ? 'bg-white/10 text-gold-300' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}>
              <Icon size={18} /> <T>{label}</T>
            </Link>
          );
        })}
      </nav>
      {area === 'portal' && (
        <div className="px-3 pb-3">
          <button onClick={() => { setOpen(false); setContact(true); }} className="flex w-full items-center gap-3 rounded-xl border border-gold-500/40 px-4 py-3 text-sm text-gold-300 transition hover:bg-white/5">
            <LifeBuoy size={18} /> Contact us
          </button>
        </div>
      )}
      <div className="border-t border-white/10 p-5">
        <p className="notranslate truncate text-sm font-medium" translate="no"><T>{user.name}</T></p>
        <p className="notranslate truncate text-xs text-white/55" translate="no">{user.email}</p>
        {area === 'portal' && user.investorId && <p className="mt-2 text-xs text-gold-300">Client ID: <span className="font-mono font-semibold">{user.investorId}</span></p>}
        <div className="mt-4 flex gap-2">
          <Link href="/" className="btn btn-outline btn-sm flex-1"><T>Website</T></Link>
          <button onClick={async () => { await logout(); router.replace('/'); }} className="btn btn-outline btn-sm flex-1"><LogOut size={14} /> Sign out</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-navy-50/40 lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="sticky top-0 hidden h-screen lg:block">{sidebar}</aside>

      <div className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-5 py-3 text-white lg:hidden">
        <Logo className="h-8" />
        <button onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85%]">{sidebar}</div>
          <button className="flex-1 bg-black/50 p-4 text-right text-white" onClick={() => setOpen(false)} aria-label="Close menu"><X className="ml-auto" /></button>
        </div>
      )}

      <IdleLogout />
      {contact && <ContactSupportModal onClose={() => setContact(false)} />}
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">{children}</main>
    </div>
  );
}
