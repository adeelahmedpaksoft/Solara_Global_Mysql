'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { clearActive, isStale, markActive, setTimedOut } from './idle';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'investor' | 'admin';
  phone?: string | null;
  country?: string | null;
  investorId?: string | null;
  address?: string | null;
  repayment?: { method: string; details: string } | null;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // Left open for too long (e.g. computer asleep overnight)? End that session instead of resuming it.
        if (isStale()) {
          await api('/auth/logout', { method: 'POST' }).catch(() => null);
          clearActive();
          if (!cancelled) setUser(null);
          return;
        }
        // Try the access cookie first, then silently fall back to the refresh cookie.
        const r = await api<{ user: User }>('/auth/me').catch(() => api<{ user: User }>('/auth/refresh', { method: 'POST' }));
        if (!cancelled) setUser(r.user);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ user: User }>('/auth/login', { body: { email, password } });
    markActive();
    setTimedOut(false);
    setUser(r.user);
    return r.user;
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => null);
    clearActive();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, setUser }), [user, loading, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
