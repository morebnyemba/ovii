'use client';

import { useEffect, useMemo, useState } from 'react';
import Decimal from 'decimal.js';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Banknote, CheckCircle2, Phone } from 'lucide-react';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { useUserStore } from '@/lib/store/useUserStore';
import { useTransactionCharge } from '@/hooks/useTransactionCharge';
import { AgentGate } from '@/components/agents/AgentGate';
import type { AgentProfileData } from '@/hooks/useAgent';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PinInput } from '@/components/ui/pin-input';

const AMOUNT_RE = /^\d+(\.\d{1,2})?$/;

function CashIn({ agent }: { agent: AgentProfileData }) {
  const { wallet, fetchWallet, isAuthenticated } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const [step, setStep] = useState<'details' | 'confirm' | 'done'>('details');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState<{ phone?: string; amount?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [earned, setEarned] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) fetchWallet();
  }, [isAuthenticated, fetchWallet]);

  const { charge, loading: chargeLoading } = useTransactionCharge('DEPOSIT', AMOUNT_RE.test(amount) ? amount : '');
  const amountDec = useMemo(() => (AMOUNT_RE.test(amount) ? new Decimal(amount) : new Decimal(0)), [amount]);
  const total = amountDec.plus(charge ?? 0);
  const insufficient = wallet ? total.greaterThan(new Decimal(wallet.balance || 0)) : false;
  const normalized = phone.replace(/[\s-]/g, '');

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!/^\+?\d{9,15}$/.test(normalized)) errs.phone = 'Enter the customer’s Ovii phone number.';
    if (amountDec.lessThanOrEqualTo(0)) errs.amount = 'Enter a valid amount.';
    else if (insufficient) errs.amount = 'Your float doesn’t cover this amount and fees.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setPin('');
    setSubmitError(null);
    setStep('confirm');
  };

  const confirm = async (pinValue = pin) => {
    if (pinValue.length !== 4 || busy) return;
    setBusy(true);
    setSubmitError(null);
    try {
      const { data } = await api.post('/agents/cash-in/', { customer_phone_number: normalized, amount: amountDec.toFixed(2), pin: pinValue });
      setEarned(data?.commission_amount ?? null);
      setReference(data?.transaction?.transaction_reference ?? null);
      setStep('done');
      fetchWallet();
    } catch (err) {
      setPin('');
      setSubmitError(getErrorMessage(err, 'Cash-in failed.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <PageHeader title="Cash in" description="Take cash from a customer and deposit it into their Ovii wallet." />
        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-card">
          <AnimatePresence mode="wait" initial={false}>
            {step === 'details' && (
              <motion.form key="d" noValidate onSubmit={next} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-5 p-5 sm:p-7">
                <div className="flex items-center justify-between rounded-2xl bg-secondary/70 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Your float</span>
                  <span className="font-semibold tabular-nums text-ovii-indigo">{wallet ? formatMoney(wallet.balance, currency) : '—'}</span>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cphone">Customer phone</Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="cphone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+263 77 123 4567" inputMode="tel" className="pl-10 tabular-nums" aria-invalid={!!errors.phone || undefined} autoFocus />
                  </div>
                  {errors.phone && <p className="text-xs font-medium text-destructive">{errors.phone}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="camount">Cash received</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{currency}</span>
                    <Input id="camount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="0.00" inputMode="decimal" className="h-14 pl-16 text-2xl font-semibold tabular-nums" aria-invalid={!!errors.amount || undefined} />
                  </div>
                  <p className="min-h-5 text-xs" aria-live="polite">
                    {errors.amount ? <span className="font-medium text-destructive">{errors.amount}</span> : amountDec.greaterThan(0) ? (
                      <span className="text-muted-foreground">Fee {chargeLoading ? '…' : formatMoney((charge ?? new Decimal(0)).toFixed(2), currency)} · From float <span className="font-semibold text-foreground tabular-nums">{formatMoney(total.toFixed(2), currency)}</span></span>
                    ) : null}
                  </p>
                </div>
                <Button type="submit" variant="gold" size="lg" block disabled={!wallet || chargeLoading}>Continue <ArrowRight /></Button>
              </motion.form>
            )}
            {step === 'confirm' && (
              <motion.div key="c" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="p-5 sm:p-7">
                <button type="button" onClick={() => setStep('details')} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Edit</button>
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">Deposit</p>
                  <p className="mt-1 text-4xl font-bold tabular-nums text-ovii-indigo">{formatMoney(amountDec.toFixed(2), currency)}</p>
                  <p className="mt-1 text-sm text-muted-foreground">into <span className="font-semibold tabular-nums text-foreground">{normalized}</span></p>
                </div>
                <p className="mt-6 text-center text-sm font-medium">Enter <span className="font-semibold">your</span> agent PIN</p>
                <div className="mt-3"><PinInput value={pin} onChange={(v) => { setPin(v); if (submitError) setSubmitError(null); }} onComplete={(v) => confirm(v)} invalid={!!submitError} disabled={busy} autoFocus aria-label="Agent PIN" /></div>
                {submitError && <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {submitError}</p>}
                <Button variant="gold" size="lg" block className="mt-6" disabled={pin.length !== 4} loading={busy} onClick={() => confirm()}>Deposit {formatMoney(amountDec.toFixed(2), currency)}</Button>
              </motion.div>
            )}
            {step === 'done' && (
              <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="p-8 text-center">
                <CheckCircle2 className="mx-auto mb-3 size-14 text-success" />
                <h2 className="text-2xl font-bold text-ovii-indigo">Deposit complete</h2>
                <p className="mt-2 text-muted-foreground">{formatMoney(amountDec.toFixed(2), currency)} sent to <span className="tabular-nums">{normalized}</span>. They’ve been notified.</p>
                {reference && <p className="mt-1 text-xs text-muted-foreground">Reference {reference}</p>}
                {earned && new Decimal(earned).greaterThan(0) && (
                  <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mx-auto mt-4 flex w-fit items-center gap-1.5 rounded-full bg-success/12 px-3 py-1.5 text-sm font-semibold text-success">
                    +{formatMoney(earned, currency)} commission earned
                  </motion.p>
                )}
                <Button variant="gold" size="lg" className="mt-6" onClick={() => { setStep('details'); setPhone(''); setAmount(''); }}>New cash-in</Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <aside className="h-fit space-y-4 lg:mt-[5.25rem]">
        <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-card">
          <p className="flex items-center gap-2 font-semibold text-ovii-indigo"><Banknote className="size-5 text-ovii-mint-dark" /> Customer cash out</p>
          <p className="mt-2 text-sm text-muted-foreground">Customers start withdrawals from their own phone. Ask them to open <span className="font-semibold text-foreground">Cash out</span> and enter your code:</p>
          <p className="mt-3 rounded-2xl bg-secondary py-3 text-center font-mono text-2xl font-bold tracking-[0.15em] text-ovii-indigo">{agent.agent_code}</p>
          <p className="mt-3 text-xs text-muted-foreground">Only hand over cash after you see the payment in your operations list.</p>
        </div>
      </aside>
    </div>
  );
}

export default function CashInOutPage() {
  return <AgentGate>{(agent) => <CashIn agent={agent} />}</AgentGate>;
}
