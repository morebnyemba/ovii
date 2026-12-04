'use client';

import { BarChart3, ShieldCheck, Zap } from 'lucide-react';
import { PartnerLanding } from '@/components/marketing/PartnerLanding';

export default function BecomeAMerchantPage() {
  return (
    <PartnerLanding
      eyebrow="Ovii for business"
      title={<>Get paid <span className="text-gradient-gold">instantly</span>, in store and online.</>}
      subtitle="Accept payments from any Ovii customer with just your phone number — or plug Ovii into your website with a simple API and signed webhooks."
      ctaLabel="Register your business"
      ctaHref="/login?redirect=/merchants/onboarding"
      features={[
        { icon: Zap, title: 'Instant settlement', body: 'Money lands in your wallet the second a customer approves.' },
        { icon: BarChart3, title: 'Live dashboard', body: 'Today’s takings, pending requests and every payment in one place.' },
        { icon: ShieldCheck, title: 'Built-in security', body: 'Customers confirm with a PIN; webhooks are HMAC-signed.' },
      ]}
      steps={[
        'Sign in or create a free Ovii account.',
        'Tell us about your business — it takes 2 minutes.',
        'Once approved, share your number or send payment requests.',
      ]}
      checklist={['An Ovii account (free)', 'Your business name', 'Registration number, if registered', 'A website or webhook URL (optional)']}
    />
  );
}
