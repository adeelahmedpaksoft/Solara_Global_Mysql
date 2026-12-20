import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/CheckoutForm';
import { PageHero } from '@/components/PageHero';

export const metadata: Metadata = { title: 'Invest Now' };

export default function InvestPage() {
  return (
    <>
      <PageHero eyebrow="Invest" title="Complete your investment" lead="Choose your amount and plan, enter your details and select a payment method. Your private investor portal is created as soon as you register." />
      <div className="bg-sky-fade"><CheckoutForm /></div>
    </>
  );
}
