'use client';

import { useMemo, useState } from 'react';
import Decimal from 'decimal.js';
import { motion } from 'framer-motion';
import { Check, Copy, Link2, MessageCircle, Share2 } from 'lucide-react';
import { useUserStore } from '@/lib/store/useUserStore';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMoney } from '@/lib/format';

const AMOUNT_RE = /^\d+(\.\d{1,2})?$/;

export default function RequestMoneyPage() {
  const { user, wallet } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  const amountValid = amount === '' || (AMOUNT_RE.test(amount) && new Decimal(amount).greaterThan(0));
  const phone = user?.phone_number ?? '';

  // A link into the payer's Send screen, pre-filled with my number, amount and note.
  const link = useMemo(() => {
    if (!phone || typeof window === 'undefined') return '';
    const params = new URLSearchParams({ to: phone });
    if (amount && amountValid) params.set('amount', new Decimal(amount).toFixed(2));
    if (note.trim()) params.set('note', note.trim().slice(0, 100));
    return `${window.location.origin}/send?${params.toString()}`;
  }, [phone, amount, amountValid, note]);

  const message = [
    `Hi! Please send me ${amount && amountValid ? formatMoney(new Decimal(amount).toFixed(2), currency) : 'money'} on Ovii`,
    note.trim() ? ` for "${note.trim()}"` : '',
    `.\nMy Ovii number: ${phone}\n${link}`,
  ].join('');

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Pay me on Ovii', text: message });
        return;
      } catch {
        /* cancelled */
      }
    }
    copy(message);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <PageHeader title="Request money" description="Share a link that opens Ovii with your details already filled in." />

      <div className="space-y-5 rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-7">
        <div className="space-y-2">
          <Label htmlFor="amount">
            Amount <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">{currency}</span>
            <Input
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="0.00"
              inputMode="decimal"
              aria-invalid={!amountValid || undefined}
              className="h-14 pl-16 text-2xl font-semibold tabular-nums"
            />
          </div>
          {!amountValid && <p className="text-xs font-medium text-destructive">Enter a valid amount (up to 2 decimals).</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="note">
            What&apos;s it for? <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder="e.g. Design work, rent share" />
        </div>
      </div>

      <motion.div
        layout
        className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-foreground shadow-card-hover"
      >
        <p className="text-sm text-foreground/70">Preview</p>
        <p className="mt-2 text-2xl font-bold tabular-nums">
          {amount && amountValid ? formatMoney(new Decimal(amount).toFixed(2), currency) : 'Any amount'}
        </p>
        <p className="mt-1 text-sm text-foreground/80">
          to <span className="font-semibold text-foreground">{user ? `${user.first_name} ${user.last_name}`.trim() : 'you'}</span> · {phone}
        </p>
        {note.trim() && <p className="mt-1 text-sm text-ovii-mint">“{note.trim()}”</p>}
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-foreground/10 px-3 py-2 text-xs text-foreground/80">
          <Link2 className="size-4 shrink-0" />
          <span className="truncate">{link || 'Loading…'}</span>
        </div>
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Button variant="gold" size="lg" onClick={share} disabled={!link || !amountValid} className="sm:col-span-1">
          <Share2 /> Share
        </Button>
        <Button
          asChild
          variant="mint"
          size="lg"
          aria-disabled={!link || !amountValid}
          className={!link || !amountValid ? 'pointer-events-none opacity-50' : undefined}
        >
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> WhatsApp
          </a>
        </Button>
        <Button variant="outline" size="lg" onClick={() => copy(link)} disabled={!link || !amountValid}>
          {copied ? <Check className="text-success" /> : <Copy />} {copied ? 'Copied' : 'Copy link'}
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        The payer still reviews the details and confirms with their own PIN. You&apos;ll be notified the moment money arrives.
      </p>
    </div>
  );
}
