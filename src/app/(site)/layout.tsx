import { AiAssistant } from '@/components/AiAssistant';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

// Render pages on every request so a new deploy is never hidden behind an old saved copy.
export const dynamic = 'force-dynamic';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
      <AiAssistant />
    </>
  );
}
