'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AlertTriangle, ChevronLeft, ChevronRight, RefreshCw, Sparkles } from 'lucide-react';
import { useUserStore, type Transaction } from '@/lib/store/useUserStore';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { describeTransaction } from '@/components/transactions/describe';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'in' | 'out';

function dayLabel(date: Date) {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, {
    weekday: 'long', month: 'short', day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

export default function HistoryPage() {
  const {
    user, transactions, wallet, fetchTransactions, loading, error,
    currentPage, totalPages, totalTransactions, isAuthenticated, _hasHydrated,
  } = useUserStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<Transaction | null>(null);
  const currency = wallet?.currency ?? 'USD';

  useEffect(() => {
    if (_hasHydrated && isAuthenticated) fetchTransactions(1);
  }, [_hasHydrated, isAuthenticated, fetchTransactions]);

  const goTo = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      fetchTransactions(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const groups = useMemo(() => {
    const visible = (transactions ?? []).filter((tx) => {
      if (filter === 'all') return true;
      return describeTransaction(tx, user?.phone_number).direction === filter;
    });
    const map = new Map<string, Transaction[]>();
    for (const tx of visible) {
      const key = dayLabel(new Date(tx.timestamp));
      map.set(key, [...(map.get(key) ?? []), tx]);
    }
    return [...map.entries()];
  }, [transactions, filter, user?.phone_number]);

  const initialLoading = !_hasHydrated || (loading.transactions && transactions.length === 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Activity"
        description={totalTransactions > 0 ? `${totalTransactions} transaction${totalTransactions === 1 ? '' : 's'}` : 'Everything you send, receive and pay.'}
        actions={
          <Button variant="outline" size="sm" onClick={() => fetchTransactions(currentPage)} disabled={loading.transactions}>
            <RefreshCw className={cn(loading.transactions && 'animate-spin')} /> Refresh
          </Button>
        }
      />

      <div className="flex gap-2" role="tablist" aria-label="Filter transactions">
        {([['all', 'All'], ['in', 'Money in'], ['out', 'Money out']] as const).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={cn(
              'relative rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              filter === key ? 'text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground border border-border'
            )}
          >
            {filter === key && (
              <motion.span layoutId="history-filter" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 450, damping: 35 }} />
            )}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <div className="rounded-3xl border border-border/70 bg-card p-3 shadow-card sm:p-4">
        {initialLoading ? (
          <ul className="space-y-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-2 py-3">
                <Skeleton className="size-11 rounded-2xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-4 w-20" />
              </li>
            ))}
          </ul>
        ) : error.transactions && transactions.length === 0 ? (
          <EmptyState
            tone="danger"
            icon={AlertTriangle}
            title="Couldn't load your activity"
            description={error.transactions}
            action={<Button variant="outline" onClick={() => fetchTransactions(1)}>Try again</Button>}
          />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title={filter === 'all' ? 'No transactions yet' : 'Nothing here on this page'}
            description={filter === 'all' ? 'Send, receive or pay and it will show up here.' : 'Try another filter or page.'}
            action={
              filter === 'all' ? (
                <Button asChild variant="gold"><Link href="/send">Send money</Link></Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn('transition-opacity', loading.transactions && 'opacity-60')}>
            {groups.map(([day, txs]) => (
              <section key={day} className="mb-2 last:mb-0">
                <h3 className="sticky top-16 z-[1] bg-card/95 px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur">
                  {day}
                </h3>
                <ul>
                  {txs.map((tx) => (
                    <li key={tx.id}>
                      <TransactionRow tx={tx} myPhone={user?.phone_number} currency={currency} onSelect={setSelected} showDate={false} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center justify-between" aria-label="Pagination">
          <Button variant="outline" onClick={() => goTo(currentPage - 1)} disabled={currentPage <= 1 || loading.transactions}>
            <ChevronLeft /> Newer
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            Page {currentPage} of {totalPages}
          </span>
          <Button variant="outline" onClick={() => goTo(currentPage + 1)} disabled={currentPage >= totalPages || loading.transactions}>
            Older <ChevronRight />
          </Button>
        </nav>
      )}

      <ReceiptModal tx={selected} myPhone={user?.phone_number} currency={currency} onClose={() => setSelected(null)} />
    </div>
  );
}
