import Link from 'next/link';

/** Wordmark from the Solara Global logo. `light` = white text for dark backgrounds. */
export function Logo({ variant = 'light', className = 'h-9', href = '/' }: { variant?: 'light' | 'dark'; className?: string; href?: string | null }) {
  const img = <img src={`/logo-text-${variant}.svg`} alt="Solara Global" className={`${className} w-auto`} />;
  return href ? (
    <Link href={href} aria-label="Solara Global home" className="inline-flex items-center">
      {img}
    </Link>
  ) : (
    img
  );
}
