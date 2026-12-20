import type { Metadata } from 'next';
import { Mail, MapPin, Phone } from 'lucide-react';
import { WhatsappIcon } from '@/components/Icons';
import { ContactForm } from '@/components/ContactForm';
import { PageHero } from '@/components/PageHero';
import { site } from '@/content/site';

export const metadata: Metadata = { title: 'Contact' };

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="We would love to hear from you" lead="Questions about the project or your investment? Send us a message and our team will reply shortly." />
      <section className="bg-sky-fade py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div className="space-y-6">
            {site.contact.emails.map((email) => (
              <div key={email} className="card flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-navy-800 text-gold-400"><Mail size={20} /></span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">Email</p>
                  <a href={`mailto:${email}`} className="mt-1 block text-navy-800 hover:text-gold-700">{email}</a>
                </div>
              </div>
            ))}
            <div className="card flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-navy-800 text-gold-400"><Phone size={20} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">Phone / WhatsApp</p>
                <div className="mt-1 flex items-center gap-3">
                  <a href={`tel:${site.contact.phone.tel}`} translate="no" dir="ltr" className="notranslate inline-block text-navy-800 hover:text-gold-700">{site.contact.phone.display}</a>
                  <a href={site.contact.phone.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="Chat on WhatsApp" className="text-[#25D366] hover:opacity-80"><WhatsappIcon /></a>
                </div>
              </div>
            </div>
            <div className="card flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-navy-800 text-gold-400"><MapPin size={20} /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">Business address</p>
                <address className="mt-1 not-italic text-navy-800">{site.contact.address.map((l) => <span key={l} className="block">{l}</span>)}</address>
              </div>
            </div>
          </div>
          <div className="card !p-8"><ContactForm /></div>
        </div>
      </section>
    </>
  );
}
