'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Percent, Wallet } from 'lucide-react';
import useSWR from 'swr';
import api from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { useUserStore } from '@/lib/store/useUserStore';
import { AgentGate } from '@/components/agents/AgentGate';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';

interface Commission {
  id: number;
  transaction_reference: string;
  amount: string;
  description: string;
  timestamp: string;
  source_reference: string | null;
  source_type: string | null;
  source_amount: string | null;
}
interface Page {
  count: number;
  total_pages: number;
  results: Commission[];
}

const fetcher = (url: string) => api.get<Page>(url).then((r) => r.data);

function Commissions({ rate, total, today }: { rate: string | number | null; total?: string; today?: string }) {
  const { wallet } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const [pageNo, setPageNo] = useState(1);
  const { data, isLoading } = useSWR(`/agents/commissions/?page=${pageNo}`, fetcher, { keepPreviousData: true });
  const rows = data?.results ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Commissions" description="What you’ve earned helping customers move money." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-card">
          <Percent className="size-5 text-ovii-mint-dark" />
          <p className="mt-3 text-2xl font-bold tabular-nums text-ovii-indigo">{rate != null ? `${rate}%` : '—'}</p>
          <p className="text-xs text-muted-foreground">Your commission rate</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-card">
          <Wallet className="size-5 text-ovii-mint-dark" />
          <p className="mt-3 text-2xl font-bold tabular-nums text-ovii-indigo">{formatMoney(total ?? '0', currency)}</p>
          <p className="text-xs text-muted-foreground">Total earned · {data?.count ?? 0} entries</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-border/70 bg-card p-4 shadow-card sm:col-span-1">
          <Wallet className="size-5 text-ovii-gold-dark" />
          <p className="mt-3 text-2xl font-bold tabular-nums text-ovii-indigo">{formatMoney(today ?? '0', currency)}</p>
          <p className="text-xs text-muted-foreground">Earned today</p>
        </div>
      </div>
      <section className="rounded-3xl border border-border/70 bg-card p-3 shadow-card sm:p-4">
        {isLoading && !data ? (
          <div className="space-y-3 p-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 rounded-2xl" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Percent} title="No commissions yet" description={Number(rate ?? 0) > 0 ? 'You earn commission on every cash-in and cash-out you process.' : 'You don’t have a commission tier yet. Contact Ovii support to get one assigned.'} />
        ) : (
          <ul className="divide-y divide-border/50">
            {rows.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-2 py-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-success/10 text-success"><Percent className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {c.source_type === 'Deposit' ? 'Cash in' : c.source_type === 'Withdrawal' ? 'Cash out' : 'Commission'}
                    {c.source_amount && <span className="font-normal text-muted-foreground"> · {formatMoney(c.source_amount, currency)}</span>}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {new Date(c.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                    {c.source_reference && <> · {c.source_reference}</>}
                  </span>
                </span>
                <span className="font-semibold tabular-nums text-success">+{formatMoney(c.amount, currency)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {(data?.total_pages ?? 1) > 1 && (
        <nav className="flex items-center justify-between">
          <Button variant="outline" onClick={() => setPageNo((p) => p - 1)} disabled={pageNo <= 1}><ChevronLeft /> Newer</Button>
          <span className="text-sm tabular-nums text-muted-foreground">Page {pageNo} of {data?.total_pages}</span>
          <Button variant="outline" onClick={() => setPageNo((p) => p + 1)} disabled={pageNo >= (data?.total_pages ?? 1)}>Older <ChevronRight /></Button>
        </nav>
      )}
    </div>
  );
}

export default function CommissionsPage() {
  return <AgentGate>{(a) => <Commissions rate={a.commission_rate} total={a.commission_total} today={a.commission_today} />}</AgentGate>;
}
