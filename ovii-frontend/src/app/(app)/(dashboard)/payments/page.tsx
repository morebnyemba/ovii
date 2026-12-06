'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Clock, Inbox, ShieldCheck, Store, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney, formatRelativeTime } from '@/lib/format';
import { useUserStore } from '@/lib/store/useUserStore';
import { usePaymentRequests, type PaymentRequest } from '@/hooks/usePaymentRequests';
import { useTransactionCharge } from '@/hooks/useTransactionCharge';
import Decimal from 'decimal.js';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { PinInput } from '@/components/ui/pin-input';

export default function PaymentRequestsPage() {
  const { requests, isLoading, error, refresh } = usePaymentRequests();
  const { wallet, user, fetchWallet, fetchTransactions } = useUserStore();
  const currency = wallet?.currency ?? 'USD';

  const [active, setActive] = useState<PaymentRequest | null>(null);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState<'approve' | 'decline' | null>(null);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const { charge, loading: chargeLoading } = useTransactionCharge('PAYMENT', active?.amount ?? '', { delay: 0 });
  const total = active ? new Decimal(active.amount).plus(charge ?? 0) : new Decimal(0);

  const open = (r: PaymentRequest) => {
    setActive(r);
    setPin('');
    setApproveError(null);
    setDone(null);
  };
  const close = () => {
    if (busy) return;
    setActive(null);
  };

  const approve = async (pinValue = pin) => {
    if (!active || pinValue.length !== 4 || busy) return;
    setBusy('approve');
    setApproveError(null);
    try {
      const { data } = await api.post(`/wallets/transactions/${active.id}/approve-payment/`, { pin: pinValue });
      setDone(data?.transaction?.transaction_reference ?? 'done');
      await Promise.all([refresh(), fetchWallet(), fetchTransactions()]);
    } catch (err) {
      setPin('');
      setApproveError(getErrorMessage(err, 'The payment could not be completed.'));
    } finally {
      setBusy(null);
    }
  };

  const decline = async (r: PaymentRequest) => {
    if (busy) return;
    setBusy('decline');
    try {
      await api.post(`/wallets/transactions/${r.id}/decline-payment/`);
      toast.success(`Declined request from ${r.merchant_name ?? 'merchant'}`);
      setActive(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Payment requests"
        description="Merchants can ask you to pay. Nothing leaves your wallet until you approve with your PIN."
      />

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-24 rounded-3xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-3xl border border-border/70 bg-card shadow-card">
          <EmptyState
            tone="danger"
            icon={AlertTriangle}
            title="Couldn't load payment requests"
            description={getErrorMessage(error)}
            action={<Button variant="outline" onClick={() => refresh()}>Try again</Button>}
          />
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-3xl border border-border/70 bg-card shadow-card">
          <EmptyState
            icon={Inbox}
            title="No pending requests"
            description="When a shop asks you to pay through Ovii, the request will appear here for you to approve."
            action={
              <Button asChild variant="outline">
                <Link href="/transfer">Pay a merchant directly</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {requests.map((r) => (
              <motion.li
                key={r.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40 }}
                className="rounded-3xl border border-border/70 bg-card p-4 shadow-card sm:p-5"
              >
                <div className="flex items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ovii-indigo/8 text-ovii-indigo">
                    <Store className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">{r.merchant_name ?? r.merchant_phone}</p>
                        <p className="truncate text-sm text-muted-foreground">{r.description || 'Payment request'}</p>
                      </div>
                      <p className="shrink-0 text-lg font-bold tabular-nums text-ovii-indigo">{formatMoney(r.amount, currency)}</p>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="size-3.5" /> {formatRelativeTime(r.timestamp)} · {r.transaction_reference}
                    </p>
                    <div className="mt-4 flex gap-2">
                      <Button variant="gold" className="flex-1 sm:flex-none" onClick={() => open(r)}>
                        Review &amp; pay
                      </Button>
                      <Button variant="outline" onClick={() => decline(r)} disabled={busy !== null}>
                        <X /> Decline
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Modal
        open={!!active}
        onClose={close}
        locked={busy === 'approve'}
        title={done ? 'Payment complete' : 'Approve payment'}
        description={done ? undefined : 'Check the details, then enter your PIN.'}
      >
        {active && done ? (
          <div className="py-2 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-success/12 text-success"
            >
              <CheckCircle2 className="size-8" />
            </motion.div>
            <p className="text-muted-foreground">
              You paid <span className="font-semibold text-foreground">{formatMoney(active.amount, currency)}</span> to{' '}
              <span className="font-semibold text-foreground">{active.merchant_name}</span>.
            </p>
            {done !== 'done' && <p className="mt-1 text-xs text-muted-foreground">Reference {done}</p>}
            <Button variant="gold" size="lg" block className="mt-6" onClick={() => setActive(null)}>
              Done
            </Button>
          </div>
        ) : active ? (
          <div>
            <div className="rounded-2xl bg-secondary/70 p-4 text-center">
              <p className="text-sm text-muted-foreground">Pay {active.merchant_name ?? active.merchant_phone}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-ovii-indigo">{formatMoney(active.amount, currency)}</p>
              {active.description && <p className="mt-1 text-sm text-muted-foreground">{active.description}</p>}
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Merchant number</dt>
                <dd className="font-medium tabular-nums">{active.merchant_phone}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-medium">{active.transaction_reference}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Fee</dt>
                <dd className="font-medium tabular-nums">{chargeLoading ? '…' : formatMoney((charge ?? new Decimal(0)).toFixed(2), currency)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <dt className="font-semibold text-foreground">Total</dt>
                <dd className="font-semibold tabular-nums text-ovii-indigo">{formatMoney(total.toFixed(2), currency)}</dd>
              </div>
              {wallet && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Your balance</dt>
                  <dd className="font-medium tabular-nums">{formatMoney(wallet.balance, currency)}</dd>
                </div>
              )}
            </dl>

            {user && !user.has_set_pin ? (
              <div className="mt-6 rounded-2xl bg-ovii-gold/15 p-4 text-sm text-ovii-indigo">
                You need a transaction PIN to approve payments.{' '}
                <Link href="/set-pin" className="font-semibold underline">Set one now</Link>
              </div>
            ) : (
              <>
                <p className="mt-6 text-center text-sm font-medium">Enter your 4-digit PIN</p>
                <div className="mt-3">
                  <PinInput
                    value={pin}
                    onChange={(v) => {
                      setPin(v);
                      if (approveError) setApproveError(null);
                    }}
                    onComplete={(v) => approve(v)}
                    invalid={!!approveError}
                    disabled={busy !== null}
                    autoFocus
                    aria-label="Transaction PIN"
                  />
                </div>
                {approveError && (
                  <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {approveError}
                  </p>
                )}
                <Button
                  variant="gold"
                  size="lg"
                  block
                  className="mt-6"
                  disabled={pin.length !== 4}
                  loading={busy === 'approve'}
                  onClick={() => approve()}
                >
                  Pay {formatMoney(total.toFixed(2), currency)}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5" /> Confirmed with your PIN
                </p>
              </>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
