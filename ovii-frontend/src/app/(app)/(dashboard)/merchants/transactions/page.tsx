'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Sparkles } from 'lucide-react';
import { useUserStore, type Transaction } from '@/lib/store/useUserStore';
import { MerchantGate } from '@/components/merchants/MerchantGate';
import { useMerchantTransactions } from '@/hooks/useMerchantTransactions';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/utils';

export default function MerchantTransactionsPage() {
  const { user, wallet } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const [pageNo, setPageNo] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const { page, isLoading, refresh } = useMerchantTransactions(pageNo, user?.role === 'MERCHANT');
  const totalPages = page?.total_pages ?? 1;

  return (
    <MerchantGate>
      {() => (
        <div className="mx-auto max-w-3xl space-y-6">
          <PageHeader
            title="Payments"
            description={page ? `${page.count} transaction${page.count === 1 ? '' : 's'}` : 'All money in and out of your business.'}
            actions={
              <Button variant="outline" size="sm" onClick={() => refresh()}>
                <RefreshCw className={cn(isLoading && 'animate-spin')} /> Refresh
              </Button>
            }
          />
          <div className="rounded-3xl border border-border/70 bg-card p-3 shadow-card sm:p-4">
            {isLoading && !page ? (
              <div className="space-y-3 p-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}</div>
            ) : (page?.results ?? []).length === 0 ? (
              <EmptyState icon={Sparkles} title="No payments yet" description="Payments from customers will appear here in real time." />
            ) : (
              <ul className={cn('divide-y divide-border/50 transition-opacity', isLoading && 'opacity-60')}>
                {page!.results.map((tx) => (
                  <li key={tx.id}>
                    <TransactionRow tx={tx} myPhone={user?.phone_number} currency={currency} onSelect={setSelected} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {totalPages > 1 && (
            <nav className="flex items-center justify-between" aria-label="Pagination">
              <Button variant="outline" onClick={() => setPageNo((p) => p - 1)} disabled={pageNo <= 1}><ChevronLeft /> Newer</Button>
              <span className="text-sm tabular-nums text-muted-foreground">Page {pageNo} of {totalPages}</span>
              <Button variant="outline" onClick={() => setPageNo((p) => p + 1)} disabled={pageNo >= totalPages}>Older <ChevronRight /></Button>
            </nav>
          )}
          <ReceiptModal tx={selected} myPhone={user?.phone_number} currency={currency} onClose={() => setSelected(null)} />
        </div>
      )}
    </MerchantGate>
  );
}
