'use client';

import { BadgeCheck, CalendarDays, Hash, MapPin, Percent, Store } from 'lucide-react';
import { AgentGate } from '@/components/agents/AgentGate';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';

export default function AgentProfilePage() {
  return (
    <AgentGate>
      {(agent) => (
        <div className="mx-auto max-w-3xl space-y-6">
          <PageHeader title="Agent profile" description="Your agent details. Contact support to update them." />
          <section className="bg-ovii-card-gradient rounded-3xl p-6 text-foreground shadow-card-hover sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-ovii-gold text-primary-foreground"><Store className="size-6" /></span>
              <div>
                <h2 className="text-xl font-bold">{agent.business_name}</h2>
                <p className="flex items-center gap-1 text-sm text-foreground/70"><MapPin className="size-3.5" /> {agent.location}</p>
              </div>
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-foreground/10 px-3 py-1 text-xs font-semibold text-ovii-mint">
                <BadgeCheck className="size-3.5" /> {agent.is_approved ? 'Approved agent' : 'Pending'}
              </span>
            </div>
          </section>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Hash, label: 'Agent code', value: <span className="font-mono tracking-wider">{agent.agent_code}</span> },
              { icon: BadgeCheck, label: 'Tier', value: agent.tier ? <Badge variant="gold">{agent.tier}</Badge> : 'Not assigned' },
              { icon: Percent, label: 'Commission rate', value: agent.commission_rate != null ? `${agent.commission_rate}%` : '—' },
              { icon: CalendarDays, label: 'Agent since', value: new Date(agent.created_at).toLocaleDateString(undefined, { dateStyle: 'long' }) },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-card">
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground"><f.icon className="size-[18px]" /></span>
                <div>
                  <dt className="text-xs text-muted-foreground">{f.label}</dt>
                  <dd className="font-semibold">{f.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      )}
    </AgentGate>
  );
}
