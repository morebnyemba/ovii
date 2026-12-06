'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useUserStore } from '@/lib/store/useUserStore';
import { useMerchant } from '@/hooks/useMerchant';
import { AuthColumn, PageIntro, SafetyNote } from '@/components/site/SiteChrome';

type Field = 'business_name' | 'business_registration_number' | 'website' | 'webhook_url';

export default function MerchantOnboardingPage() {
  const { fetchUser, user } = useUserStore();
  const router = useRouter();
  const { status } = useMerchant();
  const [form, setForm] = useState<Record<Field, string>>({ business_name: '', business_registration_number: '', website: '', webhook_url: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // Only send fields that were filled in; empty optional URLs are omitted.
      const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      await api.post('/merchants/onboarding/', payload);
      await fetchUser(); // role is now MERCHANT
      router.push('/merchants');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not submit your application.'));
      setBusy(false);
    }
  };

  const applied = status === 'pending' || status === 'approved';

  return (
    <>
      <PageIntro eyebrow="Ovii for business" title="Register your" accent="business." sub="It takes about 2 minutes. We review every business before activation." />
      <AuthColumn>
        {applied ? (
          <p>You’ve already applied. <a href="/merchants">Go to merchant hub</a></p>
        ) : user?.role === 'AGENT' ? (
          <p>Agent accounts can’t also register as merchants.</p>
        ) : (
          <form className="f" onSubmit={submit}>
            <label>Business name<input name="business_name" type="text" required minLength={2} value={form.business_name} onChange={set('business_name')} /></label>
            <label>Registration number (if registered)<input name="business_registration_number" type="text" value={form.business_registration_number} onChange={set('business_registration_number')} /></label>
            <label>Website (optional)<input name="website" type="url" inputMode="url" placeholder="https://" value={form.website} onChange={set('website')} /></label>
            <label>Webhook URL (optional)<input name="webhook_url" type="url" inputMode="url" placeholder="https://" value={form.webhook_url} onChange={set('webhook_url')} /></label>
            <label className="chk"><input type="checkbox" required /><span>I accept the <a href="/merchant-terms">Merchant Terms</a>.</span></label>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="btn" type="submit" disabled={busy} aria-busy={busy}>Submit for approval →</button>
          </form>
        )}
        <SafetyNote />
      </AuthColumn>
    </>
  );
}
