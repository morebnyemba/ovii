'use client';

import { useState } from 'react';
import { Building2, Globe, Link2, Webhook } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import type { MerchantProfile } from '@/lib/store/useUserStore';
import { MerchantGate } from '@/components/merchants/MerchantGate';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function isHttpsUrl(v: string) {
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

function SettingsForm({ profile, onSaved }: { profile: MerchantProfile; onSaved: () => void }) {
  const [webhook, setWebhook] = useState(profile.webhook_url ?? '');
  const [returnUrl, setReturnUrl] = useState(profile.return_url ?? '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ webhook?: string; returnUrl?: string }>({});
  const dirty = webhook !== (profile.webhook_url ?? '') || returnUrl !== (profile.return_url ?? '');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!isHttpsUrl(webhook.trim())) errs.webhook = 'Use a full https:// URL.';
    if (!isHttpsUrl(returnUrl.trim())) errs.returnUrl = 'Use a full https:// URL.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await api.patch('/merchants/profile/', { webhook_url: webhook.trim(), return_url: returnUrl.trim() });
      toast.success('Settings saved');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Where Ovii sends payment notifications and customers." />

      <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
        <h2 className="font-semibold text-ovii-indigo">Business</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">Verified during approval. Contact support to change these.</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            { icon: Building2, label: 'Business name', value: profile.business_name },
            { icon: Building2, label: 'Registration number', value: profile.business_registration_number || 'Not provided' },
            { icon: Globe, label: 'Website', value: profile.website || 'Not provided' },
          ].map((f) => (
            <div key={f.label} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-ovii-indigo"><f.icon className="size-4" /></span>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{f.label}</dt>
                <dd className="truncate font-medium">{f.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <form onSubmit={save} noValidate className="space-y-5 rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
        <h2 className="font-semibold text-ovii-indigo">Integration</h2>
        <div className="space-y-2">
          <Label htmlFor="webhook">Webhook URL</Label>
          <div className="relative">
            <Webhook className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="webhook" value={webhook} onChange={(e) => setWebhook(e.target.value)} placeholder="https://yourshop.com/ovii/webhook" className="pl-10 font-mono text-sm" aria-invalid={!!errors.webhook || undefined} />
          </div>
          {errors.webhook ? (
            <p className="text-xs font-medium text-destructive">{errors.webhook}</p>
          ) : (
            <p className="text-xs text-muted-foreground">We POST a signed <code className="rounded bg-secondary px-1">payment.completed</code> event here for every payment.</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="return">Return URL</Label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="return" value={returnUrl} onChange={(e) => setReturnUrl(e.target.value)} placeholder="https://yourshop.com/checkout/complete" className="pl-10 font-mono text-sm" aria-invalid={!!errors.returnUrl || undefined} />
          </div>
          {errors.returnUrl && <p className="text-xs font-medium text-destructive">{errors.returnUrl}</p>}
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="gold" disabled={!dirty} loading={saving}>Save changes</Button>
        </div>
      </form>
    </div>
  );
}

export default function MerchantSettingsPage() {
  return <MerchantGate>{(profile, refresh) => <SettingsForm key={`${profile.webhook_url}|${profile.return_url}`} profile={profile} onSaved={refresh} />}</MerchantGate>;
}
