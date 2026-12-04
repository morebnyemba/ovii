'use client';

import { Coins, MapPin, Users } from 'lucide-react';
import { PartnerLanding } from '@/components/marketing/PartnerLanding';

export default function BecomeAnAgentPage() {
  return (
    <PartnerLanding
      eyebrow="Ovii agents"
      title={<>Earn by keeping <span className="text-gradient-gold">your community</span> moving.</>}
      subtitle="Help people cash in and cash out at your shop and earn commission on every transaction. All you need is a phone and some float."
      ctaLabel="Apply to be an agent"
      ctaHref="/become-an-agent/apply"
      features={[
        { icon: Coins, title: 'Earn commission', body: 'Get paid on cash-ins and cash-outs, with higher tiers as you grow.' },
        { icon: Users, title: 'Bring in customers', body: 'People come to you for cash — and stay to shop.' },
        { icon: MapPin, title: 'Your shop, your hours', body: 'Run it alongside your existing business.' },
      ]}
      steps={[
        'Sign in or create a free Ovii account.',
        'Apply with your business details (and documents if you have them).',
        'Once approved, share your agent code and start serving customers.',
      ]}
      checklist={['An Ovii account (free)', 'A shop or fixed location', 'Business registration (helps approval)', 'Proof of address (helps approval)']}
    />
  );
}
