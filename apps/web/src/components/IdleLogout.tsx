'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { IDLE_LIMIT_MS, KEEPALIVE_MS, WARN_BEFORE_MS, markActive, lastActive, setTimedOut } from '@/lib/idle';

/**
 * Signs the person out after 10 minutes of inactivity (investors and admins). In the last minute a notice appears with a
 * "Stay signed in" button. While the person is active the session is renewed in the background, so it never ends mid-work.
 */
export function IdleLogout() {
  const { logout } = useAuth();
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  const lastPing = useRef(Date.now());
  const done = useRef(false);

  useEffect(() => {
    markActive();
    const onActivity = () => { if (!done.current) markActive(); };
    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    const tick = async () => {
      if (done.current) return;
      const idle = Date.now() - (lastActive() ?? Date.now());
      if (idle >= IDLE_LIMIT_MS) {
        done.current = true;
        setTimedOut(true);
        await logout();
        router.replace('/login?reason=timeout');
        return;
      }
      setLeft(idle >= IDLE_LIMIT_MS - WARN_BEFORE_MS ? Math.ceil((IDLE_LIMIT_MS - idle) / 1000) : null);
      // person is active: renew the session quietly
      if (idle < KEEPALIVE_MS && Date.now() - lastPing.current >= KEEPALIVE_MS) {
        lastPing.current = Date.now();
        api('/auth/refresh', { method: 'POST' }).catch(() => null);
      }
    };
    const id = window.setInterval(tick, 1000);
    return () => { window.clearInterval(id); events.forEach((e) => window.removeEventListener(e, onActivity)); };
  }, [logout, router]);

  if (left === null) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/50 p-4" role="alertdialog" aria-modal="true" aria-labelledby="idle-title">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl" translate="no">
        <h2 id="idle-title" className="font-serif text-2xl text-navy-900">Are you still there?</h2>
        <p className="mt-2 text-sm text-navy-600">For your security you will be signed out in <strong>{left}</strong> seconds because there has been no activity.</p>
        <button onClick={() => { markActive(); setLeft(null); }} className="btn btn-gold mt-5 w-full">Stay signed in</button>
      </div>
    </div>
  );
}
