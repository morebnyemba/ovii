'use client';

import { useState } from 'react';
import Decimal from 'decimal.js';
import { Check, Copy } from 'lucide-react';
import type { Transaction } from '@/lib/store/useUserStore';
import { Modal } from '@/components/ui/modal';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { describeTransaction } from './describe';

const STATUS_LABEL = {
  completed: 'Completed',
  pending: 'Pending',
  failed: 'Failed',
  settled: 'Request settled',
  declined: 'Request declined',
} as const;

/** Receipt-style detail view for a single transaction. */
export function ReceiptModal({
  tx, myPhone, currency, onClose,
}: { tx: Transaction | null; myPhone?: string; currency: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const d = tx ? describeTransaction(tx, myPhone) : null;

  const copyRef = async () => {
    if (!tx) return;
    try {
      await navigator.clipboard.writeText(tx.transaction_reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const fee = tx ? new Decimal(tx.charge_amount || 0) : new Decimal(0);

  return (
    <Modal open={!!tx} onClose={onClose} title="Transaction details">
      {tx && d && (
        <div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">{d.title}</p>
            <p
              className={cn(
                'mt-1 text-4xl font-bold tracking-tight tabular-nums',
                d.direction === 'in' && d.movedMoney ? 'text-success' : 'text-ovii-indigo'
              )}
            >
              {d.direction === 'out' ? '−' : d.direction === 'in' ? '+' : ''}
              {formatMoney(tx.amount, currency)}
            </p>
            <span
              className={cn(
                'mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold',
                d.status === 'completed' && 'bg-success/12 text-success',
                d.status === 'pending' && 'bg-warning/12 text-warning',
                d.status === 'failed' && 'bg-destructive/10 text-destructive',
                (d.status === 'settled' || d.status === 'declined') && 'bg-secondary text-muted-foreground'
              )}
            >
              {STATUS_LABEL[d.status]}
            </span>
          </div>

          <dl className="mt-6 divide-y divide-border rounded-2xl border border-border text-sm">
            <Row label="Type" value={tx.transaction_type} />
            <Row label="From" value={tx.sender} mono />
            {tx.receiver && <Row label="To" value={tx.receiver} mono />}
            {fee.greaterThan(0) && <Row label="Fee" value={formatMoney(fee.toFixed(2), currency)} mono />}
            <Row
              label="Date"
              value={new Date(tx.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
            />
            {tx.description && <Row label="Note" value={tx.description} />}
            {tx.compensates_reference && <Row label="Reverses" value={tx.compensates_reference} mono />}
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-muted-foreground">Reference</dt>
              <dd>
                <button
                  type="button"
                  onClick={copyRef}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs font-semibold transition-colors hover:bg-secondary"
                  aria-label="Copy reference"
                >
                  {tx.transaction_reference}
                  {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 text-muted-foreground" />}
                </button>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Modal>
  );
}

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className={cn('min-w-0 break-words text-right font-medium', mono && 'tabular-nums')}>{value}</dd>
    </div>
  );
}
