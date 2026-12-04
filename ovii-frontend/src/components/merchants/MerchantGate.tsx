'use client';

import Link from 'next/link';
import { AlertTriangle, Clock, Store } from 'lucide-react';
import { useMerchant } from '@/hooks/useMerchant';
import type { MerchantProfile } from '@/lib/store/useUserStore';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/errors';

/** Renders children only for approved merchants; friendly states otherwise. */
export function MerchantGate({ children }: { children: (profile: MerchantProfile, refresh: () => void) => React.ReactNode }) {
  const { profile, status, error, refresh } = useMerchant();

  if (status === 'loading') {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }

  const card = (node: React.ReactNode) => (
    <div className="mx-auto max-w-lg rounded-3xl border border-border/70 bg-card shadow-card">{node}</div>
  );

  if (status === 'none') {
    return card(
      <EmptyState
        icon={Store}
        title="Accept payments with Ovii"
        description="Register your business to get paid by Ovii customers in-store or online."
        action={<Button asChild variant="gold"><Link href="/merchants/onboarding">Register my business</Link></Button>}
      />
    );
  }
  if (status === 'pending') {
    return card(
      <EmptyState
        icon={Clock}
        title="Your application is under review"
        description="We're checking your business details. You'll get a notification as soon as you're approved — usually within 1–2 business days."
        action={<Button variant="outline" onClick={() => refresh()}>Check again</Button>}
      />
    );
  }
  if (status === 'error' || !profile) {
    return card(
      <EmptyState
        tone="danger"
        icon={AlertTriangle}
        title="Couldn't load your merchant account"
        description={getErrorMessage(error)}
        action={<Button variant="outline" onClick={() => refresh()}>Try again</Button>}
      />
    );
  }
  return <>{children(profile, () => refresh())}</>;
}
