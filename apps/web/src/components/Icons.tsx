/** Small stroke-icon set for social networks (lucide dropped its brand icons). */
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const FacebookIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);
export const InstagramIcon = () => (
  <svg {...base} aria-hidden>
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <path d="M17.5 6.5h.01" />
  </svg>
);
export const LinkedinIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);
export const TiktokIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

export const WhatsappIcon = () => (
  <svg {...base} aria-hidden>
    <path d="M3 21l1.65-4.85A8.5 8.5 0 1 1 8 19.4L3 21z" />
    <path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4a.6.6 0 0 0-.1-.8l-1.4-.8a.6.6 0 0 0-.7.1l-.5.5a3.7 3.7 0 0 1-1.7-1.7l.5-.5a.6.6 0 0 0 .1-.7l-.8-1.4a.6.6 0 0 0-.8-.1L9 9.5z" />
  </svg>
);
