'use client';

import { ArrowDownLeft, ArrowUpRight, Ban, CheckCheck, Percent, RotateCcw } from 'lucide-react';
import type { Transaction } from '@/lib/store/useUserStore';
import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { describeTransaction } from './describe';

interface TransactionRowProps {
  tx: Transaction;
  myPhone?: string;
  currency: string;
  onSelect?: (tx: Transaction) => void;
  showDate?: boolean;
}

export function TransactionRow({ tx, myPhone, currency, onSelect, showDate = true }: TransactionRowProps) {
  const d = describeTransaction(tx, myPhone);
  const when = new Date(tx.timestamp);
  const Icon = tx.is_compensation
    ? RotateCcw
    : tx.transaction_type === 'Commission'
      ? Percent
    : d.status === 'settled'
      ? CheckCheck
      : d.status === 'declined'
        ? Ban
        : d.direction === 'out'
          ? ArrowUpRight
          : ArrowDownLeft;

  const Comp = onSelect ? 'button' : 'div';

  return (
    <Comp
      type={onSelect ? 'button' : undefined}
      onClick={onSelect ? () => onSelect(tx) : undefined}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left transition-colors sm:px-3',
        onSelect && 'hover:bg-secondary/60 focus-visible:bg-secondary/60'
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-2xl',
          tx.is_compensation
            ? 'bg-foreground/10 text-foreground'
            : !d.movedMoney && d.status !== 'pending'
              ? 'bg-secondary text-muted-foreground'
              : d.direction === 'out'
                ? 'bg-ovii-coral/10 text-ovii-coral-dark'
                : 'bg-success/10 text-success'
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{d.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {showDate && when.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          {showDate && ' · '}
          {when.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
          {d.status === 'pending' && <Badge variant="warning">Pending</Badge>}
          {d.status === 'failed' && <Badge variant="danger">Failed</Badge>}
          {d.status === 'settled' && <Badge>Settled</Badge>}
          {d.status === 'declined' && <Badge>Declined</Badge>}
          {tx.is_compensation && <Badge className="bg-foreground/10 text-foreground">Reversal</Badge>}
        </span>
      </span>
      <span
        className={cn(
          'shrink-0 text-sm font-semibold tabular-nums',
          !d.movedMoney ? 'text-muted-foreground' : d.direction === 'out' ? 'text-foreground' : 'text-success',
          (d.status === 'failed' || d.status === 'declined') && 'line-through'
        )}
      >
        {d.direction === 'out' ? '−' : d.direction === 'in' ? '+' : ''}
        {formatMoney(tx.amount, currency)}
      </span>
    </Comp>
  );
}
