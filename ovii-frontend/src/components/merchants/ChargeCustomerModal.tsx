'use client';

import { useState } from 'react';
import Decimal from 'decimal.js';
import { AlertTriangle, CheckCircle2, Phone } from 'lucide-react';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const AMOUNT_RE = /^\d+(\.\d{1,2})?$/;

/**
 * Sends a payment request to a customer (same endpoint merchants call from
 * their own systems). The customer approves it in their Ovii app with a PIN.
 */
export function ChargeCustomerModal({
  open, onClose, apiKey, currency, onCreated,
}: { open: boolean; onClose: () => void; apiKey?: string; currency: string; onCreated?: () => void }) {
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ ref: string; amount: string; phone: string } | null>(null);

  const close = () => {
    if (busy) return;
    onClose();
    setTimeout(() => {
      setSent(null);
      setPhone('');
      setAmount('');
      setDescription('');
      setError(null);
    }, 200);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const p = phone.replace(/[\s-]/g, '');
    if (!/^\+?\d{9,15}$/.test(p)) return setError('Enter the customer’s Ovii phone number.');
    if (!AMOUNT_RE.test(amount) || new Decimal(amount).lessThanOrEqualTo(0)) return setError('Enter a valid amount.');
    if (!apiKey) return setError('Your API key is unavailable. Reload the page.');
    setBusy(true);
    try {
      const { data } = await api.post(
        '/merchants/request-payment/',
        {
          customer_phone_number: p,
          amount: new Decimal(amount).toFixed(2),
          description: description.trim(),
          // A fresh idempotency key per submission protects against double taps.
          external_reference_id: `dash-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        },
        { headers: { Authorization: `Api-Key ${apiKey}` } }
      );
      setSent({ ref: data?.transaction_reference ?? '', amount: new Decimal(amount).toFixed(2), phone: p });
      onCreated?.();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send the request.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} locked={busy} title={sent ? 'Request sent' : 'Charge a customer'} description={sent ? undefined : 'They’ll get a request in their Ovii app to approve with their PIN.'}>
      {sent ? (
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-success/12 text-success">
            <CheckCircle2 className="size-8" />
          </div>
          <p className="text-muted-foreground">
            Asked <span className="font-semibold text-foreground tabular-nums">{sent.phone}</span> to pay{' '}
            <span className="font-semibold text-foreground">{formatMoney(sent.amount, currency)}</span>.
          </p>
          {sent.ref && <p className="mt-1 text-xs text-muted-foreground">Reference {sent.ref}</p>}
          <p className="mt-3 text-sm text-muted-foreground">It will show as completed in your payments once they approve.</p>
          <Button variant="gold" size="lg" block className="mt-6" onClick={close}>Done</Button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="c-phone">Customer phone</Label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="c-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+263 77 123 4567" inputMode="tel" className="pl-10 tabular-nums" autoFocus />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-amount">Amount</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{currency}</span>
              <Input id="c-amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} placeholder="0.00" inputMode="decimal" className="h-14 pl-16 text-2xl font-semibold tabular-nums" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-desc">Description <span className="font-normal text-muted-foreground">(shown to customer)</span></Label>
            <Input id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={100} placeholder="e.g. Order #1042" />
          </div>
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
          <Button type="submit" variant="gold" size="lg" block loading={busy}>Send payment request</Button>
        </form>
      )}
    </Modal>
  );
}
