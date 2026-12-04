'use client';

import Link from 'next/link';
import { AlertTriangle, Briefcase, Clock } from 'lucide-react';
import { useAgent, type AgentProfileData } from '@/hooks/useAgent';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/errors';

/** Renders children only for approved agents; friendly states otherwise. */
export function AgentGate({ children }: { children: (profile: AgentProfileData) => React.ReactNode }) {
  const { profile, status, error, refresh } = useAgent();

  if (status === 'loading') {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  }
  const card = (node: React.ReactNode) => <div className="mx-auto max-w-lg rounded-3xl border border-border/70 bg-card shadow-card">{node}</div>;

  if (status === 'none') {
    return card(
      <EmptyState
        icon={Briefcase}
        title="Become an Ovii agent"
        description="Earn commission helping your community cash in and cash out."
        action={<Button asChild variant="gold"><Link href="/become-an-agent">Learn more</Link></Button>}
      />
    );
  }
  if (status === 'pending') {
    return card(
      <EmptyState
        icon={Clock}
        title="Your agent application is under review"
        description="We'll notify you as soon as you're approved. This usually takes 1–3 business days."
        action={<Button variant="outline" onClick={() => refresh()}>Check again</Button>}
      />
    );
  }
  if (status === 'error' || !profile) {
    return card(
      <EmptyState tone="danger" icon={AlertTriangle} title="Couldn't load your agent account" description={getErrorMessage(error)} action={<Button variant="outline" onClick={() => refresh()}>Try again</Button>} />
    );
  }
  return <>{children(profile)}</>;
}
