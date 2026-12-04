'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Decimal from 'decimal.js';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Banknote, CheckCircle2, Lock, MapPin, ShieldCheck } from 'lucide-react';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { useUserStore } from '@/lib/store/useUserStore';
import { useTransactionCharge } from '@/hooks/useTransactionCharge';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PinInput } from '@/components/ui/pin-input';

const AMOUNT_RE = /^\d+(\.\d{1,2})?$/;
type Step = 'details' | 'confirm' | 'done';

const STEPS = [
  { title: 'Find an agent', body: 'Visit any Ovii agent and ask for their agent code.' },
  { title: 'Enter the details', body: 'Type the agent code and how much cash you want.' },
  { title: 'Confirm & collect', body: 'Approve with your PIN, show the confirmation, take your cash.' },
];

export default function CashoutPage() {
  const { user, wallet, fetchWallet, fetchTransactions, isAuthenticated } = useUserStore();
  const currency = wallet?.currency ?? 'USD';

  const [step, setStep] = useState<Step>('details');
  const [agentCode, setAgentCode] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState<{ agent?: string; amount?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);

  // The backend currently records customer cash-outs as transfers, so quote that tariff.
  const { charge, loading: chargeLoading } = useTransactionCharge('TRANSFER', AMOUNT_RE.test(amount) ? amount : '');

  useEffect(() => {
    if (isAuthenticated) fetchWallet();
  }, [isAuthenticated, fetchWallet]);

  const amountDec = useMemo(() => (AMOUNT_RE.test(amount) ? new Decimal(amount) : new Decimal(0)), [amount]);
  const total = amountDec.plus(charge ?? 0);
  const insufficient = wallet ? total.greaterThan(new Decimal(wallet.balance || 0)) : false;

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!agentCode.trim()) errs.agent = 'Enter the agent code shown at the agent.';
    if (!AMOUNT_RE.test(amount) || amountDec.lessThanOrEqualTo(0)) errs.amount = 'Enter a valid amount.';
    else if (insufficient) errs.amount = 'Not enough balance to cover this amount and fees.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setPin('');
    setSubmitError(null);
    setStep('confirm');
  };

  const confirm = async (pinValue = pin) => {
    if (pinValue.length !== 4 || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { data } = await api.post('/agents/cash-out/', {
        agent_code: agentCode.trim(),
        amount: amountDec.toFixed(2),
        pin: pinValue,
      });
      setReceipt(data?.detail ?? 'Cash-out successful.');
      setStep('done');
      fetchWallet();
      fetchTransactions();
    } catch (err) {
      setPin('');
      setSubmitError(getErrorMessage(err, 'Cash out failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setStep('details');
    setAgentCode('');
    setAmount('');
    setPin('');
    setReceipt(null);
  };

  if (user && !user.has_set_pin) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <PageHeader title="Cash out" description="Withdraw cash at any Ovii agent." />
        <div className="rounded-3xl border border-border/70 bg-card p-8 text-center shadow-card">
          <Lock className="mx-auto mb-3 size-8 text-ovii-gold-dark" />
          <p className="font-semibold text-ovii-indigo">Set your transaction PIN first</p>
          <Button asChild variant="gold" className="mt-5"><Link href="/set-pin">Set PIN</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <PageHeader title="Cash out" description="Withdraw cash at any Ovii agent near you." />

        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card">
          <AnimatePresence mode="wait" initial={false}>
            {step === 'details' && (
              <motion.form key="d" noValidate onSubmit={next} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5 p-5 sm:p-7">
                <div className="flex items-center justify-between rounded-2xl bg-secondary/70 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Available</span>
                  <span className="font-semibold tabular-nums text-ovii-indigo">{wallet ? formatMoney(wallet.balance, currency) : '—'}</span>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="agent">Agent code</Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="agent" value={agentCode} onChange={(e) => setAgentCode(e.target.value.toUpperCase())} placeholder="e.g. AG-12345" autoCapitalize="characters" className="pl-10 font-mono tracking-wide" aria-invalid={!!errors.agent || undefined} />
                  </div>
                  {errors.agent && <p className="text-xs font-medium text-destructive">{errors.agent}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{currency}</span>
                    <Input id="amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="0.00" inputMode="decimal" className="h-14 pl-16 text-2xl font-semibold tabular-nums" aria-invalid={!!errors.amount || undefined} />
                  </div>
                  <p className="min-h-5 text-xs" aria-live="polite">
                    {errors.amount ? (
                      <span className="font-medium text-destructive">{errors.amount}</span>
                    ) : amountDec.greaterThan(0) ? (
                      <span className="text-muted-foreground">
                        Fee {chargeLoading ? '…' : formatMoney((charge ?? new Decimal(0)).toFixed(2), currency)} · Total{' '}
                        <span className="font-semibold text-foreground tabular-nums">{formatMoney(total.toFixed(2), currency)}</span>
                      </span>
                    ) : null}
                  </p>
                </div>
                <Button type="submit" variant="gold" size="lg" block disabled={!wallet || chargeLoading}>
                  Continue <ArrowRight />
                </Button>
              </motion.form>
            )}

            {step === 'confirm' && (
              <motion.div key="c" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="p-5 sm:p-7">
                <button type="button" onClick={() => setStep('details')} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
                  <ArrowLeft className="size-4" /> Edit details
                </button>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">You&apos;re withdrawing</p>
                  <p className="mt-1 text-4xl font-bold tabular-nums text-ovii-indigo">{formatMoney(amountDec.toFixed(2), currency)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">at agent <span className="font-mono font-semibold text-foreground">{agentCode.trim()}</span></p>
                </div>
                <dl className="mt-6 divide-y divide-border rounded-2xl border border-border text-sm">
                  <div className="flex justify-between px-4 py-3"><dt className="text-muted-foreground">Fee</dt><dd className="font-medium tabular-nums">{formatMoney((charge ?? new Decimal(0)).toFixed(2), currency)}</dd></div>
                  <div className="flex justify-between px-4 py-3"><dt className="font-semibold">Total from wallet</dt><dd className="font-semibold tabular-nums text-ovii-indigo">{formatMoney(total.toFixed(2), currency)}</dd></div>
                </dl>
                <p className="mt-6 text-center text-sm font-medium">Enter your PIN to confirm</p>
                <div className="mt-3">
                  <PinInput value={pin} onChange={(v) => { setPin(v); if (submitError) setSubmitError(null); }} onComplete={(v) => confirm(v)} invalid={!!submitError} disabled={submitting} autoFocus aria-label="Transaction PIN" />
                </div>
                {submitError && (
                  <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {submitError}
                  </p>
                )}
                <Button variant="gold" size="lg" block className="mt-6" disabled={pin.length !== 4} loading={submitting} onClick={() => confirm()}>
                  Withdraw {formatMoney(amountDec.toFixed(2), currency)}
                </Button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" /> Only confirm while you&apos;re with the agent</p>
              </motion.div>
            )}

            {step === 'done' && (
              <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="p-8 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-success/12 text-success">
                  <CheckCircle2 className="size-10" />
                </motion.div>
                <h2 className="text-2xl font-bold text-ovii-indigo">Collect your cash</h2>
                <p className="mt-2 text-muted-foreground">{receipt}</p>
                <p className="mt-4 text-3xl font-bold tabular-nums text-ovii-indigo">{formatMoney(amountDec.toFixed(2), currency)}</p>
                <p className="text-sm text-muted-foreground">from agent <span className="font-mono">{agentCode.trim()}</span></p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <Button variant="gold" size="lg" onClick={reset}>Done</Button>
                  <Button asChild variant="outline" size="lg"><Link href="/history">View activity</Link></Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <aside className="h-fit rounded-3xl border border-border/70 bg-card p-5 shadow-card lg:mt-[5.25rem]">
        <div className="mb-4 flex items-center gap-2 font-semibold text-ovii-indigo">
          <Banknote className="size-5 text-ovii-mint-dark" /> How cash out works
        </div>
        <ol className="space-y-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ovii-gold/20 text-xs font-bold text-ovii-indigo">{i + 1}</span>
              <span>
                <span className="block text-sm font-semibold text-foreground">{s.title}</span>
                <span className="block text-sm text-muted-foreground">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
