'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, CheckCircle2, FileText, Globe, ShieldCheck, Webhook } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useUserStore } from '@/lib/store/useUserStore';
import { useMerchant } from '@/hooks/useMerchant';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Fields = 'business_name' | 'business_registration_number' | 'website' | 'webhook_url';

function validUrl(v: string) {
  if (!v) return true;
  try {
    return ['https:', 'http:'].includes(new URL(v).protocol);
  } catch {
    return false;
  }
}

const PERKS = [
  'Get paid in-store by phone number',
  'Send payment requests to customers',
  'API access with signed webhooks',
];

export default function MerchantOnboardingPage() {
  const router = useRouter();
  const { fetchUser, user } = useUserStore();
  const { status } = useMerchant();
  const [form, setForm] = useState<Record<Fields, string>>({ business_name: '', business_registration_number: '', website: '', webhook_url: '' });
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const set = (k: Fields) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (form.business_name.trim().length < 2) errs.business_name = 'Enter your business name.';
    if (!validUrl(form.website.trim())) errs.website = 'Enter a full URL, e.g. https://example.com';
    if (!validUrl(form.webhook_url.trim())) errs.webhook_url = 'Enter a full URL, e.g. https://example.com/webhook';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      // Only send fields that were filled in; empty optional URLs are omitted.
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      await api.post('/merchants/onboarding/', payload);
      await fetchUser(); // role is now MERCHANT
      toast.success('Application submitted!');
      router.push('/merchants');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not submit your application.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'pending' || status === 'approved') {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-border/70 bg-card p-8 text-center shadow-card">
        <CheckCircle2 className="mx-auto mb-3 size-10 text-success" />
        <p className="font-semibold text-ovii-indigo">You&apos;ve already applied</p>
        <Button className="mt-5" variant="gold" onClick={() => router.push('/merchants')}>Go to merchant hub</Button>
      </div>
    );
  }

  const field = (k: Fields, label: string, icon: React.ComponentType<{ className?: string }>, props: React.ComponentProps<typeof Input> = {}, hint?: string) => {
    const Icon = icon;
    return (
      <div className="space-y-2">
        <Label htmlFor={k}>{label}</Label>
        <div className="relative">
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id={k} value={form[k]} onChange={set(k)} className="pl-10" aria-invalid={!!errors[k] || undefined} {...props} />
        </div>
        {errors[k] ? <p className="text-xs font-medium text-destructive">{errors[k]}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    );
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <PageHeader title="Register your business" description="Start accepting Ovii payments. Applications are usually reviewed within 1–2 business days." />
        {user?.role === 'AGENT' ? (
          <div className="rounded-3xl border border-border/70 bg-card p-6 text-sm text-muted-foreground shadow-card">Agent accounts can’t also register as merchants.</div>
        ) : (
          <form noValidate onSubmit={submit} className="space-y-5 rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-7">
            {field('business_name', 'Business name', Building2, { placeholder: 'e.g. Tendai’s Hardware', autoFocus: true })}
            {field('business_registration_number', 'Registration number (optional)', FileText, { placeholder: 'Company or trading licence number' })}
            {field('website', 'Website (optional)', Globe, { placeholder: 'https://', inputMode: 'url' })}
            {field('webhook_url', 'Webhook URL (optional)', Webhook, { placeholder: 'https://', inputMode: 'url' }, 'You can add this later in Settings.')}
            <Button type="submit" variant="gold" size="lg" block loading={submitting}>Submit application</Button>
          </form>
        )}
      </div>
      <aside className="bg-ovii-card-gradient h-fit rounded-3xl p-6 text-white shadow-card-hover lg:mt-[5.25rem]">
        <ShieldCheck className="size-8 text-ovii-mint" />
        <h2 className="mt-3 text-lg font-semibold">What you get</h2>
        <ul className="mt-3 space-y-3">
          {PERKS.map((p) => (
            <li key={p} className="flex gap-2 text-sm text-white/85"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ovii-gold" /> {p}</li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
