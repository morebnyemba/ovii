'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, type Variants } from 'framer-motion';
import Decimal from 'decimal.js';
import {
  AlertTriangle, ArrowDownLeft, ArrowDownToLine, ArrowUpRight, Banknote, ChevronRight, Eye, EyeOff,
  Gift, RefreshCw, Send, ShieldCheck, Sparkles, Store, Users, Wallet as WalletIcon,
} from 'lucide-react';
import { useUserStore, type Transaction } from '@/lib/store/useUserStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney, greeting } from '@/lib/format';
import { cn } from '@/lib/utils';

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

const QUICK_ACTIONS = [
  { label: 'Send', href: '/send', icon: Send, tint: 'bg-ovii-gold/15 text-ovii-gold-dark' },
  { label: 'Request', href: '/request', icon: ArrowDownToLine, tint: 'bg-ovii-mint/15 text-ovii-mint-dark' },
  { label: 'Pay', href: '/transfer', icon: Store, tint: 'bg-ovii-indigo/10 text-ovii-indigo' },
  { label: 'Cash out', href: '/cashout', icon: Banknote, tint: 'bg-ovii-coral/12 text-ovii-coral-dark' },
] as const;

const SHORTCUTS = [
  { label: 'Beneficiaries', description: 'People you pay often', href: '/beneficiaries', icon: Users },
  { label: 'Invite friends', description: 'Earn rewards for referrals', href: '/referrals', icon: Gift },
  { label: 'Verification', description: 'Unlock higher limits', href: '/kyc', icon: ShieldCheck },
] as const;

/** Card shell shared by dashboard sections (defined at module scope so it never remounts). */
function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <motion.section
      variants={item}
      className={cn('rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6', className)}
    >
      {children}
    </motion.section>
  );
}

function summarize(transactions: Transaction[], phone: string | undefined) {
  let sent = new Decimal(0);
  let received = new Decimal(0);
  for (const tx of transactions) {
    let amount: Decimal;
    try {
      amount = new Decimal(tx.amount || 0);
    } catch {
      continue;
    }
    if (tx.sender === phone) sent = sent.plus(amount);
    else received = received.plus(amount);
  }
  const count = transactions.length;
  const avg = count ? sent.plus(received).div(count) : new Decimal(0);
  return { sent, received, net: received.minus(sent), avg, count };
}

function TransactionRow({ tx, phone, currency }: { tx: Transaction; phone?: string; currency: string }) {
  const outgoing = tx.sender === phone;
  const counterparty = outgoing ? tx.receiver || 'Unknown' : tx.sender || 'Unknown';
  const failed = tx.status === 'FAILED';
  const pending = tx.status === 'PENDING';

  return (
    <li className="flex items-center gap-3 rounded-2xl px-2 py-3 transition-colors hover:bg-secondary/60 sm:px-3">
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-2xl',
          outgoing ? 'bg-ovii-coral/10 text-ovii-coral-dark' : 'bg-success/10 text-success'
        )}
      >
        {outgoing ? <ArrowUpRight className="size-5" /> : <ArrowDownLeft className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {outgoing ? 'To' : 'From'} <span className="tabular-nums">{counterparty}</span>
        </p>
        <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          {new Date(tx.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          {' · '}
          {new Date(tx.timestamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
          {pending && <Badge variant="warning">Pending</Badge>}
          {failed && <Badge variant="danger">Failed</Badge>}
        </p>
      </div>
      <p
        className={cn(
          'shrink-0 text-sm font-semibold tabular-nums',
          failed ? 'text-muted-foreground line-through' : outgoing ? 'text-foreground' : 'text-success'
        )}
      >
        {outgoing ? '−' : '+'}
        {formatMoney(tx.amount, currency)}
      </p>
    </li>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading your dashboard">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-56 w-full rounded-3xl" />
      <div className="grid grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-3xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-3xl" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    user, wallet, transactions, fetchWallet, fetchTransactions, loading, error, isAuthenticated, _hasHydrated,
  } = useUserStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);

  useEffect(() => {
    if (_hasHydrated && isAuthenticated) {
      fetchWallet();
      fetchTransactions();
    }
  }, [_hasHydrated, isAuthenticated, fetchWallet, fetchTransactions]);

  const insights = useMemo(() => summarize(transactions ?? [], user?.phone_number), [transactions, user?.phone_number]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([fetchWallet(), fetchTransactions()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Only show the full skeleton on first load; background refreshes keep the UI in place.
  if (!_hasHydrated || (loading.wallet && !wallet)) return <DashboardSkeleton />;

  if (error.wallet && !wallet) {
    return (
      <EmptyState
        className="min-h-[60vh]"
        tone="danger"
        icon={AlertTriangle}
        title="We couldn't load your wallet"
        description={`${error.wallet}. Check your connection and try again.`}
        action={
          <Button variant="gold" onClick={() => fetchWallet()}>
            <RefreshCw /> Try again
          </Button>
        }
      />
    );
  }

  if (!wallet) {
    return (
      <EmptyState
        className="min-h-[60vh]"
        icon={WalletIcon}
        title="Your wallet is being set up"
        description="This usually takes a few seconds. Refresh in a moment."
        action={
          <Button variant="outline" onClick={handleRefresh} loading={isRefreshing}>
            Refresh
          </Button>
        }
      />
    );
  }

  const currency = wallet.currency;
  const recent = (transactions ?? []).slice(0, 5);
  const kycLevel = Number(user?.verification_level ?? 0);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Greeting */}
      <motion.div variants={item} className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{greeting()},</p>
          <h1 className="truncate text-2xl font-bold tracking-tight text-ovii-indigo sm:text-3xl">
            {user?.first_name || 'there'} <span aria-hidden>👋</span>
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing} aria-label="Refresh balance and activity">
          <RefreshCw className={cn(isRefreshing && 'animate-spin')} />
          <span className="hidden sm:inline">{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
        </Button>
      </motion.div>

      {/* Balance card */}
      <motion.section
        variants={item}
        className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-white shadow-card-hover sm:p-8"
      >
        <div className="bg-grid-faint pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-medium text-white/70">
              <WalletIcon className="size-4" /> Available balance
            </span>
            <div className="flex items-center gap-2">
              {kycLevel > 0 && (
                <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-ovii-mint sm:inline-flex">
                  <ShieldCheck className="size-3.5" /> Verified L{kycLevel}
                </span>
              )}
              <button
                type="button"
                onClick={() => setHideBalance((v) => !v)}
                className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                aria-pressed={hideBalance}
              >
                {hideBalance ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
            </div>
          </div>

          <motion.p
            key={wallet.balance}
            initial={{ opacity: 0.4, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-4xl font-bold tracking-tight tabular-nums sm:text-5xl"
          >
            {hideBalance ? (
              <span aria-label="Balance hidden">{currency} ••••••</span>
            ) : (
              <>
                <span className="mr-2 align-top text-lg font-semibold text-white/60 sm:text-xl">{currency}</span>
                {formatMoney(wallet.balance, currency, { hideCurrency: true })}
              </>
            )}
          </motion.p>

          {insights.count > 0 && (
            <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/[0.08] p-3 backdrop-blur-sm">
                <p className="flex items-center gap-1 text-xs text-white/60">
                  <ArrowDownLeft className="size-3.5 text-ovii-mint" /> Money in
                </p>
                <p className="mt-1 font-semibold tabular-nums text-ovii-mint">
                  {hideBalance ? '••••' : formatMoney(insights.received.toFixed(2), currency)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.08] p-3 backdrop-blur-sm">
                <p className="flex items-center gap-1 text-xs text-white/60">
                  <ArrowUpRight className="size-3.5 text-ovii-coral" /> Money out
                </p>
                <p className="mt-1 font-semibold tabular-nums text-[#ff9b9b]">
                  {hideBalance ? '••••' : formatMoney(insights.sent.toFixed(2), currency)}
                </p>
              </div>
              <p className="col-span-2 text-[11px] text-white/45">Based on your {insights.count} most recent transactions</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="gold" size="lg">
              <Link href="/send">
                <Send /> Send money
              </Link>
            </Button>
            <Button asChild variant="glass" size="lg">
              <Link href="/request">
                <ArrowDownToLine /> Request
              </Link>
            </Button>
          </div>
        </div>
      </motion.section>

      {/* Quick actions */}
      <motion.div variants={item} className="grid grid-cols-4 gap-2 sm:gap-3">
        {QUICK_ACTIONS.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-border/70 bg-card px-2 py-4 text-center shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <span className={cn('flex size-11 items-center justify-center rounded-2xl transition-transform group-hover:scale-110', a.tint)}>
              <a.icon className="size-5" />
            </span>
            <span className="text-xs font-semibold text-foreground sm:text-sm">{a.label}</span>
          </Link>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent activity */}
        <Panel className="lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ovii-indigo">Recent activity</h2>
            <Link href="/history" className="flex items-center text-sm font-semibold text-ovii-indigo/70 hover:text-ovii-indigo">
              See all <ChevronRight className="size-4" />
            </Link>
          </div>

          {loading.transactions && recent.length === 0 ? (
            <ul className="space-y-2">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-3 px-2 py-3">
                  <Skeleton className="size-11 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-20" />
                </li>
              ))}
            </ul>
          ) : error.transactions && recent.length === 0 ? (
            <EmptyState
              tone="danger"
              icon={AlertTriangle}
              title="Couldn't load your activity"
              description={error.transactions}
              action={
                <Button variant="outline" size="sm" onClick={() => fetchTransactions()}>
                  Try again
                </Button>
              }
            />
          ) : recent.length > 0 ? (
            <ul className="-mx-2 divide-y divide-border/50 sm:-mx-3">
              {recent.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} phone={user?.phone_number} currency={currency} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Sparkles}
              title="No transactions yet"
              description="Send or receive money and it will show up here instantly."
              action={
                <Button asChild variant="gold" size="sm">
                  <Link href="/send">Make your first transfer</Link>
                </Button>
              }
            />
          )}
        </Panel>

        <div className="space-y-6">
          {/* Insights */}
          {insights.count > 0 && (
            <Panel>
              <h2 className="text-lg font-semibold text-ovii-indigo">Insights</h2>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-secondary/70 p-3">
                  <dt className="text-xs text-muted-foreground">Net flow</dt>
                  <dd
                    className={cn(
                      'mt-1 font-semibold tabular-nums',
                      insights.net.isPositive() && !insights.net.isZero() ? 'text-success' : insights.net.isNegative() ? 'text-destructive' : 'text-foreground'
                    )}
                  >
                    {formatMoney(insights.net.toFixed(2), currency, { signed: true })}
                  </dd>
                </div>
                <div className="rounded-2xl bg-secondary/70 p-3">
                  <dt className="text-xs text-muted-foreground">Avg. size</dt>
                  <dd className="mt-1 font-semibold tabular-nums text-foreground">{formatMoney(insights.avg.toFixed(2), currency)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex gap-3 rounded-2xl border border-ovii-mint/30 bg-ovii-mint/[0.07] p-3">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-ovii-mint-dark" />
                <p className="text-sm text-muted-foreground">
                  {insights.net.isNegative()
                    ? 'More is going out than coming in lately. Keep an eye on your cash flow.'
                    : kycLevel < 2
                      ? 'Complete your verification to unlock higher transaction limits.'
                      : 'Invite friends to Ovii and earn rewards when they join.'}
                </p>
              </div>
            </Panel>
          )}

          {/* Shortcuts */}
          <Panel className="p-2 sm:p-2">
            <ul>
              {SHORTCUTS.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} className="group flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-secondary/70">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-ovii-indigo">
                      <s.icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">{s.label}</span>
                      <span className="block text-xs text-muted-foreground">{s.description}</span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </motion.div>
  );
}
