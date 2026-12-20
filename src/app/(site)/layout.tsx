import { AiAssistant } from '@/components/AiAssistant';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';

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
