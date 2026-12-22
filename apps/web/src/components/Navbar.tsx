'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LanguageBar, LanguagePills } from './LanguageSwitcher';
import { Logo } from './Logo';
import { nav } from '@/content/site';
import { useAuth } from '@/lib/auth-context';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();
  const portalHref = user?.role === 'admin' ? '/admin' : '/portal';

  return (
    <>
    <LanguageBar />
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/95 backdrop-blur">
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Logo className="h-10" />

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {nav.map((n) => {
            const active = n.href === '/' ? pathname === '/' : pathname.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={`text-sm transition hover:text-gold-300 ${active ? 'text-gold-300' : 'text-white/85'}`}>
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href={user ? portalHref : '/login'} className="btn btn-outline btn-sm whitespace-nowrap">
            {user ? (user.role === 'admin' ? 'Admin panel' : 'My portal') : 'Investor login'}
          </Link>
          <Link href="/invest" className="btn btn-gold btn-sm">
            Invest Now
          </Link>
        </div>

        <button className="text-white lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy-900 lg:hidden">
          <div className="container-x flex flex-col gap-1 py-4">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-2 py-3 text-white/90 hover:bg-white/5">
                {n.label}
              </Link>
            ))}
            <div className="mt-3 border-t border-white/10 pt-3"><LanguagePills /></div>
            <div className="mt-3 flex gap-3">
              <Link href={user ? portalHref : '/login'} onClick={() => setOpen(false)} className="btn btn-outline btn-sm flex-1">
                {user ? 'My portal' : 'Investor login'}
              </Link>
              <Link href="/invest" onClick={() => setOpen(false)} className="btn btn-gold btn-sm flex-1">
                Invest Now
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
    </>
  );
}
