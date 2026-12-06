'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Decimal from 'decimal.js';
import { motion } from 'framer-motion';
import { ArrowDownLeft, ChevronRight, Code2, Clock, Plus, Receipt, Settings, Sparkles, Store, TrendingUp } from 'lucide-react';
import { useUserStore, type Transaction } from '@/lib/store/useUserStore';
import { MerchantGate } from '@/components/merchants/MerchantGate';
import { ChargeCustomerModal } from '@/components/merchants/ChargeCustomerModal';
import { useMerchantTransactions } from '@/hooks/useMerchantTransactions';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/format';

function isToday(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString();
}

export default function MerchantHubPage() {
  const { user, wallet } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const [charging, setCharging] = useState(false);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const { page, isLoading, refresh } = useMerchantTransactions(1, user?.role === 'MERCHANT');
  const myPhone = user?.phone_number;

  const stats = useMemo(() => {
    const rows = page?.results ?? [];
    const incoming = rows.filter((t) => t.receiver === myPhone && t.status === 'COMPLETED');
    const today = incoming.filter((t) => isToday(t.timestamp));
    const sum = (list: Transaction[]) => list.reduce((acc, t) => acc.plus(new Decimal(t.amount || 0)), new Decimal(0));
    const pending = rows.filter((t) => t.status === 'PENDING' && t.receiver === myPhone);
    return {
      todayTotal: sum(today),
      todayCount: today.length,
      recentTotal: sum(incoming),
      pendingCount: pending.length,
      pendingTotal: sum(pending),
    };
  }, [page, myPhone]);

  return (
    <MerchantGate>
      {(profile) => (
        <div className="space-y-6">
          <PageHeader
            title={
              <span className="flex items-center gap-2">
                {profile.business_name}
                <Badge variant="success" className="align-middle">Approved</Badge>
              </span>
            }
            description="Your business dashboard."
            actions={
              <Button variant="gold" onClick={() => setCharging(true)}>
                <Plus /> Charge a customer
              </Button>
            }
          />

          {/* Takings */}
          <section className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-foreground shadow-card-hover sm:p-8">
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <p className="flex items-center gap-2 text-sm text-foreground/70"><TrendingUp className="size-4" /> Today&apos;s takings</p>
                {isLoading && !page ? (
                  <div className="mt-3 h-12 w-48 animate-pulse rounded-xl bg-foreground/10" />
                ) : (
                  <motion.p key={stats.todayTotal.toString()} initial={{ opacity: 0.5, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-4xl font-bold tabular-nums sm:text-5xl">
                    {formatMoney(stats.todayTotal.toFixed(2), currency)}
                  </motion.p>
                )}
                <p className="mt-1 text-sm text-foreground/70">
                  {stats.todayCount} payment{stats.todayCount === 1 ? '' : 's'} today
                </p>
              </div>
              <div className="grid gap-3">
                <div className="rounded-2xl bg-foreground/[0.08] p-3">
                  <p className="text-xs text-foreground/60">Wallet balance</p>
                  <p className="mt-1 font-semibold tabular-nums">{wallet ? formatMoney(wallet.balance, currency) : '—'}</p>
                </div>
                <div className="rounded-2xl bg-foreground/[0.08] p-3">
                  <p className="flex items-center gap-1 text-xs text-foreground/60"><Clock className="size-3" /> Awaiting customers</p>
                  <p className="mt-1 font-semibold tabular-nums text-ovii-gold">
                    {stats.pendingCount} · {formatMoney(stats.pendingTotal.toFixed(2), currency)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent payments */}
            <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6 lg:col-span-2">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">Recent payments</h2>
                <Link href="/merchants/transactions" className="flex items-center text-sm font-semibold text-foreground/70 hover:text-foreground">
                  See all <ChevronRight className="size-4" />
                </Link>
              </div>
              {isLoading && !page ? (
                <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}</div>
              ) : (page?.results ?? []).length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="No payments yet"
                  description="Share your Ovii number with customers or send them a payment request."
                  action={<Button variant="gold" size="sm" onClick={() => setCharging(true)}>Charge a customer</Button>}
                />
              ) : (
                <ul className="-mx-2 divide-y divide-border/50 sm:-mx-3">
                  {page!.results.slice(0, 6).map((tx) => (
                    <li key={tx.id}>
                      <TransactionRow tx={tx} myPhone={myPhone} currency={currency} onSelect={setSelected} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="space-y-6">
              {/* How customers pay */}
              <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card">
                <h2 className="flex items-center gap-2 font-semibold text-foreground"><Store className="size-5 text-ovii-mint-dark" /> Get paid</h2>
                <ul className="mt-3 space-y-3 text-sm">
                  <li className="flex gap-3">
                    <ArrowDownLeft className="mt-0.5 size-4 shrink-0 text-success" />
                    <span><span className="font-semibold">In store:</span> customers tap <em>Pay merchant</em> and enter <span className="font-semibold tabular-nums">{myPhone}</span>.</span>
                  </li>
                  <li className="flex gap-3">
                    <Receipt className="mt-0.5 size-4 shrink-0 text-ovii-gold-dark" />
                    <span><span className="font-semibold">Requests:</span> send a payment request; they approve with their PIN.</span>
                  </li>
                  <li className="flex gap-3">
                    <Code2 className="mt-0.5 size-4 shrink-0 text-foreground" />
                    <span><span className="font-semibold">Online:</span> use the API and signed webhooks.</span>
                  </li>
                </ul>
              </section>

              <section className="rounded-3xl border border-border/70 bg-card p-2 shadow-card">
                {[
                  { href: '/merchants/api-keys', icon: Code2, label: 'Developers', sub: 'API key, webhooks, docs' },
                  { href: '/merchants/settings', icon: Settings, label: 'Settings', sub: 'Webhook & return URLs' },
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
          </div>

          <ChargeCustomerModal
            open={charging}
            onClose={() => setCharging(false)}
            apiKey={profile.api_key}
            currency={currency}
            onCreated={() => refresh()}
          />
          <ReceiptModal tx={selected} myPhone={myPhone} currency={currency} onClose={() => setSelected(null)} />
        </div>
      )}
    </MerchantGate>
  );
}
