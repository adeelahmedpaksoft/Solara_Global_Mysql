'use client';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { useEffect, useState } from 'react';
import { FALLBACK_MIN_INVESTMENT } from '@/content/site';

/** Reads the minimum investment from the API so it is only ever defined in one place (apps/api/.env). */
export function MinInvestment() {
  const [text, setText] = useState(money(FALLBACK_MIN_INVESTMENT));
  useEffect(() => {
    api<{ minInvestment: number; currency: string }>('/checkout/config')
      .then((c) => setText(money(c.minInvestment, c.currency)))
      .catch(() => setText(money(FALLBACK_MIN_INVESTMENT)));
  }, []);
  return <>{text}</>;
}
