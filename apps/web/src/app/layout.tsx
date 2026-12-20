import type { Metadata } from 'next';
import { ZelleFixer } from '@/components/ZelleFixer';
import { CurrencyFixer } from '@/components/CurrencyFixer';
import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { site } from '@/content/site';

export const metadata: Metadata = {
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
        <ZelleFixer />
        <CurrencyFixer />
      </body>
    </html>
  );
}
