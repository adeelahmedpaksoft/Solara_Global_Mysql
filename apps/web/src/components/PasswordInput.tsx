'use client';
import { useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';

/** Password field with the "eye" button that shows or hides what is typed. */
export function PasswordInput({ id, value, onChange, autoComplete, placeholder }: { id: string; value: string; onChange: (v: string) => void; autoComplete?: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} required autoComplete={autoComplete} placeholder={placeholder} className="input pe-12" value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-navy-400 hover:text-navy-800">
        {show ? <Eye size={18} /> : <EyeOff size={18} />}
      </button>
    </div>
  );
}

/** Same rules as the server: 10+ characters, an upper-case letter, a lower-case letter and a number. */
export const passwordChecks = (p: string) => [
  { label: 'At least 10 characters', ok: p.length >= 10 },
  { label: 'An upper-case letter (A-Z)', ok: /[A-Z]/.test(p) },
  { label: 'A lower-case letter (a-z)', ok: /[a-z]/.test(p) },
  { label: 'A number (0-9)', ok: /[0-9]/.test(p) },
];
export const passwordValid = (p: string) => passwordChecks(p).every((c) => c.ok);

export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="mt-2 space-y-1 text-xs" aria-label="Password rules">
      {passwordChecks(password).map((c) => (
        <li key={c.label} className={`flex items-center gap-1.5 ${c.ok ? 'text-emerald-600' : 'text-navy-400'}`}>
          {c.ok ? <Check size={13} /> : <X size={13} />} {c.label}
        </li>
      ))}
    </ul>
  );
}
