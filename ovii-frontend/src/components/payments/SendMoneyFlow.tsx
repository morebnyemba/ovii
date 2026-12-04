'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import Decimal from 'decimal.js';
import { z } from 'zod';
import {
  AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Lock, MessageSquare, ShieldCheck, Store, UserRound,
} from 'lucide-react';
import { useUserStore } from '@/lib/store/useUserStore';
import { useTransactionCharge } from '@/hooks/useTransactionCharge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PinInput } from '@/components/ui/pin-input';
import { PageHeader } from '@/components/ui/page-header';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

const detailsSchema = z.object({
  recipient: z.string().trim().min(1, { message: 'Enter a phone number or @OviiTag.' }),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, { message: 'Enter a valid amount (up to 2 decimals).' })
    .refine((v) => new Decimal(v).greaterThan(0), { message: 'Amount must be greater than zero.' }),
  note: z.string().max(100, { message: 'Note must be 100 characters or less.' }).optional(),
});

type Step = 'details' | 'review' | 'done';
type FieldErrors = Partial<Record<'recipient' | 'amount' | 'note', string>>;

export interface SendMoneyFlowProps {
  variant?: 'person' | 'merchant';
}

const COPY = {
  person: {
    title: 'Send money',
    description: 'Instant transfers to anyone on Ovii.',
    recipientLabel: 'Recipient',
    recipientPlaceholder: '+263 77 123 4567 or @oviitag',
    cta: 'Send',
    done: 'Money sent',
    icon: UserRound,
  },
  merchant: {
    title: 'Pay a merchant',
    description: "Pay shops and businesses using their Ovii merchant number.",
    recipientLabel: 'Merchant phone number',
    recipientPlaceholder: '+263 77 123 4567',
    cta: 'Pay',
    done: 'Payment complete',
    icon: Store,
  },
} as const;

const QUICK_AMOUNTS = ['5', '10', '20', '50', '100'];

export function SendMoneyFlow({ variant = 'person' }: SendMoneyFlowProps) {
  const copy = COPY[variant];
  const { user, wallet, loading, sendMoney, fetchWallet, isAuthenticated, error: storeError } = useUserStore();

  // Pre-fill from a shared request link: /send?to=+263...&amount=10.00&note=Rent
  const params = useSearchParams();
  const [step, setStep] = useState<Step>('details');
  const [recipient, setRecipient] = useState(() => params?.get('to') ?? '');
  const [amount, setAmount] = useState(() => {
    const a = params?.get('amount') ?? '';
    return /^\d+(\.\d{1,2})?$/.test(a) ? a : '';
  });
  const [note, setNote] = useState(() => (params?.get('note') ?? '').slice(0, 100));
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { charge, loading: chargeLoading } = useTransactionCharge('TRANSFER', amount, { destination: recipient });

  // Always show a fresh balance before moving money.
  useEffect(() => {
    if (isAuthenticated) fetchWallet();
  }, [isAuthenticated, fetchWallet]);

  const amountDec = useMemo(() => {
    try {
      return amount ? new Decimal(amount) : new Decimal(0);
    } catch {
      return new Decimal(0);
    }
  }, [amount]);
  const total = amountDec.plus(charge ?? 0);
  const balance = useMemo(() => {
    try {
      return wallet ? new Decimal(wallet.balance) : null;
    } catch {
      return null;
    }
  }, [wallet]);
  const insufficient = balance !== null && total.greaterThan(balance);
  const currency = wallet?.currency ?? 'USD';

  const goToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const result = detailsSchema.safeParse({ recipient, amount, note: note || undefined });
    if (!result.success) {
      const next: FieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof FieldErrors;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    if (insufficient) {
      setSubmitError('Your balance does not cover this amount plus fees.');
      return;
    }
    setPin('');
    setStep('review');
  };

  const confirm = async (pinValue = pin) => {
    if (pinValue.length !== 4 || loading.sendMoney) return;
    setSubmitError(null);
    const ok = await sendMoney(recipient.trim(), amountDec.toFixed(2), pinValue, note.trim() || undefined);
    if (ok) {
      setStep('done');
    } else {
      setPin('');
      setSubmitError(useUserStore.getState().error.sendMoney ?? 'The transfer could not be completed.');
    }
  };

  const reset = () => {
    setRecipient('');
    setAmount('');
    setNote('');
    setPin('');
    setErrors({});
    setSubmitError(null);
    setStep('details');
  };

  if (user && !user.has_set_pin) {
    return (
      <div className="mx-auto max-w-lg">
        <PageHeader title={copy.title} description={copy.description} />
        <div className="mt-6 rounded-3xl border border-border/70 bg-card p-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-ovii-gold/15 text-ovii-gold-dark">
            <Lock className="size-6" />
          </div>
          <h2 className="text-xl font-semibold text-ovii-indigo">Create your transaction PIN</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            For your security, every payment is confirmed with a 4-digit PIN. It only takes a moment to set up.
          </p>
          <Button asChild variant="gold" size="lg" className="mt-6">
            <Link href="/set-pin">Set PIN now</Link>
          </Button>
        </div>
      </div>
    );
  }

  const stepIndex = step === 'details' ? 0 : step === 'review' ? 1 : 2;

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={copy.title} description={copy.description} />

      {/* Progress */}
      <ol className="mt-6 flex items-center gap-2" aria-label="Progress">
        {['Details', 'Confirm', 'Done'].map((label, i) => (
          <li key={label} className="flex flex-1 flex-col gap-1.5">
            <span className={cn('h-1.5 rounded-full transition-colors duration-300', i <= stepIndex ? 'bg-ovii-gold' : 'bg-border')} />
            <span className={cn('text-xs font-medium', i <= stepIndex ? 'text-ovii-indigo' : 'text-muted-foreground')}>{label}</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card">
        <AnimatePresence mode="wait" initial={false}>
          {step === 'details' && (
            <motion.form
              key="details"
              noValidate
              onSubmit={goToReview}
              initial={{ opacity: 0, x: -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="space-y-5 p-5 sm:p-7"
            >
              <div className="flex items-center justify-between rounded-2xl bg-secondary/70 px-4 py-3">
                <span className="text-sm text-muted-foreground">Available</span>
                <span className="font-semibold tabular-nums text-ovii-indigo">
                  {wallet ? formatMoney(wallet.balance, currency) : '—'}
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="recipient">{copy.recipientLabel}</Label>
                <div className="relative">
                  <copy.icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="recipient"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder={copy.recipientPlaceholder}
                    autoComplete="tel"
                    inputMode={variant === 'merchant' ? 'tel' : 'text'}
                    aria-invalid={!!errors.recipient || undefined}
                    aria-describedby={errors.recipient ? 'recipient-error' : undefined}
                    className="pl-10"
                  />
                </div>
                {errors.recipient && <p id="recipient-error" className="text-xs font-medium text-destructive">{errors.recipient}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    {currency}
                  </span>
                  <Input
                    id="amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
                    placeholder="0.00"
                    inputMode="decimal"
                    autoComplete="off"
                    aria-invalid={!!errors.amount || insufficient || undefined}
                    aria-describedby="amount-help"
                    className="h-14 pl-16 text-2xl font-semibold tabular-nums"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_AMOUNTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setAmount(q)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                        amount === q ? 'border-ovii-indigo bg-ovii-indigo text-white' : 'border-border bg-card text-foreground hover:bg-secondary'
                      )}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <div id="amount-help" className="min-h-5 text-xs" aria-live="polite">
                  {errors.amount ? (
                    <span className="font-medium text-destructive">{errors.amount}</span>
                  ) : insufficient ? (
                    <span className="font-medium text-destructive">Not enough balance to cover this amount and fees.</span>
                  ) : amountDec.greaterThan(0) ? (
                    <span className="text-muted-foreground">
                      Fee {chargeLoading ? '…' : formatMoney((charge ?? new Decimal(0)).toFixed(2), currency)} · Total{' '}
                      <span className="font-semibold text-foreground tabular-nums">{formatMoney(total.toFixed(2), currency)}</span>
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="note">
                  Note <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <div className="relative">
                  <MessageSquare className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="What's it for?"
                    maxLength={100}
                    className="pl-10"
                  />
                </div>
                {errors.note && <p className="text-xs font-medium text-destructive">{errors.note}</p>}
              </div>

              {submitError && (
                <p role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {submitError}
                </p>
              )}

              <Button type="submit" variant="gold" size="lg" block disabled={!wallet || chargeLoading}>
                Continue <ArrowRight />
              </Button>
            </motion.form>
          )}

          {step === 'review' && (
            <motion.div
              key="review"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22 }}
              className="p-5 sm:p-7"
            >
              <button
                type="button"
                onClick={() => {
                  setStep('details');
                  setSubmitError(null);
                }}
                className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-4" /> Edit details
              </button>

              <div className="text-center">
                <p className="text-sm text-muted-foreground">You&apos;re {variant === 'merchant' ? 'paying' : 'sending'}</p>
                <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums text-ovii-indigo">{formatMoney(amountDec.toFixed(2), currency)}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  to <span className="font-semibold text-foreground">{recipient.trim()}</span>
                </p>
              </div>

              <dl className="mt-6 divide-y divide-border rounded-2xl border border-border text-sm">
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-medium tabular-nums">{formatMoney(amountDec.toFixed(2), currency)}</dd>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-muted-foreground">Fee</dt>
                  <dd className="font-medium tabular-nums">{formatMoney((charge ?? new Decimal(0)).toFixed(2), currency)}</dd>
                </div>
                {note.trim() && (
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-muted-foreground">Note</dt>
                    <dd className="truncate font-medium">{note.trim()}</dd>
                  </div>
                )}
                <div className="flex justify-between px-4 py-3">
                  <dt className="font-semibold text-foreground">Total</dt>
                  <dd className="font-semibold tabular-nums text-ovii-indigo">{formatMoney(total.toFixed(2), currency)}</dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3">
                <p className="text-center text-sm font-medium text-foreground">Enter your 4-digit PIN to confirm</p>
                <PinInput
                  value={pin}
                  onChange={(v) => {
                    setPin(v);
                    if (submitError) setSubmitError(null);
                  }}
                  onComplete={(v) => confirm(v)}
                  invalid={!!submitError}
                  disabled={loading.sendMoney}
                  autoFocus
                  aria-label="Transaction PIN"
                />
              </div>

              {submitError && (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {submitError || storeError.sendMoney}
                </p>
              )}

              <Button
                type="button"
                variant="gold"
                size="lg"
                block
                className="mt-6"
                onClick={() => confirm()}
                disabled={pin.length !== 4}
                loading={loading.sendMoney}
              >
                {loading.sendMoney ? 'Processing…' : `${copy.cta} ${formatMoney(total.toFixed(2), currency)}`}
              </Button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5" /> Protected by your PIN over an encrypted connection
              </p>
            </motion.div>
          )}

          {step === 'done' && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="p-8 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.05 }}
                className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-success/12 text-success"
              >
                <CheckCircle2 className="size-10" />
              </motion.div>
              <h2 className="text-2xl font-bold text-ovii-indigo">{copy.done}</h2>
              <p className="mt-2 text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">{formatMoney(amountDec.toFixed(2), currency)}</span> to{' '}
                <span className="font-semibold text-foreground">{recipient.trim()}</span>
              </p>
              {wallet && (
                <p className="mt-1 text-sm text-muted-foreground">
                  New balance <span className="tabular-nums">{formatMoney(wallet.balance, currency)}</span>
                </p>
              )}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button variant="gold" size="lg" onClick={reset}>
                  {variant === 'merchant' ? 'Make another payment' : 'Send again'}
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/dashboard">Back to home</Link>
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
