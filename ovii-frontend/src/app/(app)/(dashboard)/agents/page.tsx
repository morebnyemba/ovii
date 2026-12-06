'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Decimal from 'decimal.js';
import { ArrowDownToLine, Banknote, Check, ChevronRight, Copy, Percent, Sparkles, TrendingUp, UserRound } from 'lucide-react';
import { useUserStore, type Transaction } from '@/lib/store/useUserStore';
import { AgentGate } from '@/components/agents/AgentGate';
import { usePagedTransactions } from '@/hooks/usePagedTransactions';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/format';

export default function AgentHubPage() {
  const { user, wallet } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const myPhone = user?.phone_number;
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [copied, setCopied] = useState(false);
  const { page, isLoading } = usePagedTransactions('/agents/transactions/', 1, user?.role === 'AGENT');

  const today = useMemo(() => {
    const rows = (page?.results ?? []).filter(
      (t) => t.status === 'COMPLETED' && new Date(t.timestamp).toDateString() === new Date().toDateString()
    );
    const sum = (l: Transaction[]) => l.reduce((a, t) => a.plus(new Decimal(t.amount || 0)), new Decimal(0));
    // Legacy cash-ins/outs (before DEPOSIT/WITHDRAWAL types) were transfers with a known description.
    const isCashIn = (t: Transaction) => t.sender === myPhone && (t.transaction_type === 'Deposit' || t.description?.startsWith('Agent cash-in for'));
    const isCashOut = (t: Transaction) => t.receiver === myPhone && (t.transaction_type === 'Withdrawal' || t.description?.startsWith('Customer cash-out to agent'));
    const cashIn = rows.filter(isCashIn);
    const cashOut = rows.filter(isCashOut);
    return { cashIn: sum(cashIn), cashInCount: cashIn.length, cashOut: sum(cashOut), cashOutCount: cashOut.length };
  }, [page, myPhone]);

  return (
    <AgentGate>
      {(agent) => (
        <div className="space-y-6">
          <PageHeader
            title={agent.business_name}
            description={<span className="flex items-center gap-2">Agent · {agent.location} {agent.tier && <Badge variant="gold">{agent.tier}</Badge>}</span>}
            actions={
              <Button asChild variant="gold">
                <Link href="/agents/cash-in-out"><ArrowDownToLine /> Cash in</Link>
              </Button>
            }
          />

          <section className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-foreground shadow-card-hover sm:p-8">
            <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-sm text-foreground/70">Float balance</p>
                <p className="mt-1 text-4xl font-bold tabular-nums sm:text-5xl">{wallet ? formatMoney(wallet.balance, currency) : '—'}</p>
                <p className="mt-1 text-sm text-foreground/70">Used for customer cash-ins. Customer cash-outs top it up.</p>
              </div>
              <div className="rounded-2xl bg-foreground/10 p-4 backdrop-blur-sm">
                <p className="text-xs text-foreground/60">Your agent code — customers enter this to cash out</p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <span className="font-mono text-3xl font-bold tracking-[0.15em]">{agent.agent_code || '—'}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(agent.agent_code).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="rounded-lg p-2 text-foreground/80 hover:bg-foreground/10"
                    aria-label="Copy agent code"
                  >
                    {copied ? <Check className="size-5 text-ovii-mint" /> : <Copy className="size-5" />}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { icon: ArrowDownToLine, label: 'Cash in today', value: formatMoney(today.cashIn.toFixed(2), currency), sub: `${today.cashInCount} deposits` },
              { icon: Banknote, label: 'Cash out today', value: formatMoney(today.cashOut.toFixed(2), currency), sub: `${today.cashOutCount} withdrawals` },
              { icon: Percent, label: 'Commission rate', value: agent.commission_rate != null ? `${agent.commission_rate}%` : '—', sub: agent.tier ?? 'No tier' },
              { icon: TrendingUp, label: 'Earned today', value: formatMoney(agent.commission_today ?? '0', currency), sub: `${formatMoney(agent.commission_total ?? '0', currency)} all time` },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-border/70 bg-card p-4 shadow-card">
                <s.icon className="size-5 text-ovii-mint-dark" />
                <p className="mt-3 text-xl font-bold tabular-nums text-foreground">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label} · {s.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6 lg:col-span-2">
              <h2 className="mb-2 text-lg font-semibold text-foreground">Recent operations</h2>
              {isLoading && !page ? (
                <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}</div>
              ) : (page?.results ?? []).length === 0 ? (
                <EmptyState icon={Sparkles} title="No operations yet" description="Cash-ins and customer cash-outs will appear here." />
              ) : (
                <ul className="-mx-2 divide-y divide-border/50 sm:-mx-3">
                  {page!.results.slice(0, 8).map((tx) => (
                    <li key={tx.id}><TransactionRow tx={tx} myPhone={myPhone} currency={currency} onSelect={setSelected} /></li>
                  ))}
                </ul>
              )}
            </section>
            <section className="h-fit rounded-3xl border border-border/70 bg-card p-2 shadow-card">
              {[
                { href: '/agents/cash-in-out', icon: ArrowDownToLine, label: 'Cash in for a customer', sub: 'Deposit from your float' },
                { href: '/agents/commissions', icon: Percent, label: 'Commissions', sub: 'Your earnings' },
                { href: '/agents/profile', icon: UserRound, label: 'Agent profile', sub: 'Code, tier and details' },
              ].map((s) => (
                <Link key={s.href} href={s.href} className="group flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-secondary/70">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground"><s.icon className="size-[18px]" /></span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{s.label}</span>
                    <span className="block text-xs text-muted-foreground">{s.sub}</span>
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              ))}
            </section>
          </div>
          <ReceiptModal tx={selected} myPhone={myPhone} currency={currency} onClose={() => setSelected(null)} />
        </div>
      )}
    </AgentGate>
  );
}
