'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Copy, Eye, EyeOff, KeyRound, RefreshCw, ShieldCheck, Webhook } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { MerchantGate } from '@/components/merchants/MerchantGate';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { cn } from '@/lib/utils';

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'https://api.oviira.com/api').replace(/\/$/, '');

function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl bg-black text-[13px] text-foreground/90">
      <div className="flex items-center justify-between border-b border-foreground/10 px-4 py-2">
        <span className="text-xs font-semibold text-foreground/50">{label}</span>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(code).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-foreground/60 hover:bg-foreground/10 hover:text-foreground"
        >
          {copied ? <Check className="size-3.5 text-ovii-mint" /> : <Copy className="size-3.5" />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="scrollbar-thin overflow-x-auto p-4 font-mono leading-relaxed"><code>{code}</code></pre>
    </div>
  );
}

function Developers({ apiKey, onRotated }: { apiKey: string; onRotated: () => void }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [tab, setTab] = useState<'node' | 'python'>('node');

  const masked = `${apiKey.slice(0, 8)}${'•'.repeat(20)}${apiKey.slice(-4)}`;

  const rotate = async () => {
    setRotating(true);
    try {
      await api.post('/merchants/profile/regenerate-key/');
      toast.success('New API key generated. Update your integration.');
      setConfirming(false);
      setShow(true);
      onRotated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRotating(false);
    }
  };

  const samples = {
    curl: `curl -X POST ${API_BASE}/merchants/request-payment/ \\
  -H "Authorization: Api-Key $OVII_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "customer_phone_number": "+263771234567",
    "amount": "25.00",
    "description": "Order #1042",
    "external_reference_id": "order-1042"
  }'`,
    node: `import crypto from "node:crypto";

// Express: app.post("/ovii/webhook", express.raw({ type: "application/json" }), handler)
export function verifyOviiWebhook(rawBody, headers, apiKey) {
  const ts = headers["x-ovii-timestamp"];
  const sig = headers["x-ovii-signature"] ?? "";
  if (!ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false; // replay window
  const expected = "sha256=" + crypto
    .createHmac("sha256", apiKey)
    .update(\`\${ts}.\`)
    .update(rawBody)
    .digest("hex");
  return sig.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}`,
    python: `import hashlib, hmac, time

def verify_ovii_webhook(raw_body: bytes, headers, api_key: str) -> bool:
    ts = headers.get("X-Ovii-Timestamp", "")
    sig = headers.get("X-Ovii-Signature", "")
    if not ts or abs(time.time() - int(ts)) > 300:  # replay window
        return False
    expected = "sha256=" + hmac.new(
        api_key.encode(), f"{ts}.".encode() + raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(sig, expected)`,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Developers" description="Connect your website, POS or app to Ovii." />

      {/* API key */}
      <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ovii-gold/20 text-foreground"><KeyRound className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-foreground">Secret API key</h2>
            <p className="text-sm text-muted-foreground">Authenticates your server and signs webhooks. Never put it in a website or mobile app.</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-border bg-secondary/60 p-2 pl-4">
          <code className="min-w-0 flex-1 truncate font-mono text-sm">{show ? apiKey : masked}</code>
          <Button variant="ghost" size="icon-sm" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide key' : 'Show key'}>
            {show ? <EyeOff /> : <Eye />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(apiKey).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="text-success" /> : <Copy />} {copied ? 'Copied' : 'Copy'}
          </Button>
        </div>
        <Button variant="ghost" size="sm" className="mt-3 text-destructive hover:bg-destructive/10" onClick={() => setConfirming(true)}>
          <RefreshCw /> Roll key
        </Button>
      </section>

      {/* Payment requests */}
      <section className="space-y-4 rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
        <div>
          <h2 className="font-semibold text-foreground">1. Request a payment</h2>
          <p className="text-sm text-muted-foreground">
            Creates a pending request the customer approves in their app. Re-sending the same <code className="rounded bg-secondary px-1">external_reference_id</code> returns the original request instead of charging twice.
          </p>
        </div>
        <CodeBlock label="POST /merchants/request-payment/" code={samples.curl} />
      </section>

      {/* Webhooks */}
      <section className="space-y-4 rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-foreground"><Webhook className="size-5" /> 2. Receive signed webhooks</h2>
          <p className="text-sm text-muted-foreground">
            When a payment completes we POST the transaction to your{' '}
            <Link href="/merchants/settings" className="font-semibold text-foreground underline-offset-2 hover:underline">webhook URL</Link>.
            Verify every request before fulfilling an order.
          </p>
        </div>
        <ul className="grid gap-2 text-sm sm:grid-cols-3">
          {[
            ['X-Ovii-Event', 'payment.completed'],
            ['X-Ovii-Timestamp', 'Unix seconds'],
            ['X-Ovii-Signature', 'sha256=HMAC(key, "ts.body")'],
          ].map(([h, v]) => (
            <li key={h} className="rounded-xl bg-secondary/70 p-3">
              <code className="block font-mono text-xs font-semibold">{h}</code>
              <span className="text-xs text-muted-foreground">{v}</span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2" role="tablist">
          {(['node', 'python'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn('rounded-full px-3 py-1 text-xs font-semibold', tab === t ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground')}
            >
              {t === 'node' ? 'Node.js' : 'Python'}
            </button>
          ))}
        </div>
        <CodeBlock label={tab === 'node' ? 'verify.js' : 'verify.py'} code={tab === 'python' ? samples.python : samples.node} />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" /> Sign the raw request body, not re-serialized JSON.</p>
      </section>

      <Modal open={confirming} onClose={() => setConfirming(false)} locked={rotating} title="Roll your API key?" description="Your current key stops working immediately.">
        <div className="flex gap-3 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          Any server still using the old key will fail to create payment requests and verify webhooks until you update it.
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirming(false)} disabled={rotating}>Cancel</Button>
          <Button variant="destructive" onClick={rotate} loading={rotating}>Roll key</Button>
        </div>
      </Modal>
    </div>
  );
}

export default function DevelopersPage() {
  return <MerchantGate>{(profile, refresh) => <Developers apiKey={String(profile.api_key ?? '')} onRotated={refresh} />}</MerchantGate>;
}
