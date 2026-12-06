'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatPhoneInput, PHONE_HINT, toE164 } from '@/lib/phone';
import { useUserStore } from '@/lib/store/useUserStore';
import { useCsrf } from '@/hooks/useCsrf';
import { OtpStep } from '@/components/site/OtpStep';
import { SiteIcon } from '@/components/site/SiteIcon';
import { AuthColumn, PageIntro, SafetyNote } from '@/components/site/SiteChrome';

const REFERRAL_MAX = 10;
const cleanReferral = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, REFERRAL_MAX);

type Fields = { first_name: string; last_name: string; phone_number: string; email: string };

/** Prefilled from ?ref=. Only this input waits for JS, so the rest of the form is in the HTML. */
function ReferralInput() {
  const ref = cleanReferral(useSearchParams().get('ref') ?? '');
  return <ReferralBox defaultValue={ref} />;
}
function ReferralBox({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <input
      name="referral_code" type="text" autoComplete="off" autoCapitalize="characters" maxLength={REFERRAL_MAX}
      defaultValue={defaultValue}
      onInput={(e) => { e.currentTarget.value = cleanReferral(e.currentTarget.value); }}
    />
  );
}

export default function RegisterPage() {
  useCsrf();
  const router = useRouter();
  const { login } = useUserStore();
  const [form, setForm] = useState<Fields>({ first_name: '', last_name: '', phone_number: '', email: '' });
  const [requestId, setRequestId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof Fields, transform: (v: string) => string = (v) => v) =>
    (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: transform(e.target.value) }));

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    // Read before any await: React clears e.currentTarget once the handler yields.
    const referral = cleanReferral(String(new FormData(e.currentTarget as HTMLFormElement).get('referral_code') ?? ''));
    setError(null);
    if (!form.first_name.trim() || !form.last_name.trim()) return setError('Please enter your first and last name');
    const phone = toE164(form.phone_number);
    if (!phone) return setError(PHONE_HINT);
    setBusy(true);
    try {
      const { data } = await api.post('/users/register/start/', {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone_number: phone,
        email: form.email.trim() || undefined,
        referral_code: referral || undefined,
      });
      setRequestId(data.request_id);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string): Promise<string | null> => {
    try {
      const { data } = await api.post('/users/auth/register/', { request_id: requestId, code });
      await login(data.user, data.tokens.access, data.tokens.refresh);
      router.push('/set-pin'); // different root layout, so a full page load
      return null;
    } catch (err) {
      return getErrorMessage(err);
    }
  };

  const resend = async (): Promise<string | null> => {
    try {
      const { data } = await api.post('/users/otp/request/', { phone_number: toE164(form.phone_number) });
      setRequestId(data.request_id);
      return null;
    } catch (err) {
      return getErrorMessage(err);
    }
  };

  if (requestId) {
    return <OtpStep onVerify={verify} onResend={resend} onChangeNumber={() => setRequestId(null)} />;
  }

  return (
    <>
      <PageIntro eyebrow="Open account" title="Let’s get you" accent="moving." sub="A few minutes, no stress. We’ll guide you through every step." />
      <AuthColumn>
        <div className="ring sm"><SiteIcon name="userPlus" /></div>
        <form className="f" onSubmit={start}>
          <label>First name<input name="first_name" type="text" autoComplete="given-name" required value={form.first_name} onChange={set('first_name')} /></label>
          <label>Last name<input name="last_name" type="text" autoComplete="family-name" required value={form.last_name} onChange={set('last_name')} /></label>
          <label>
            Mobile number
            <input name="phone_number" type="tel" autoComplete="tel" inputMode="tel" placeholder="+263 771 234 567" required value={form.phone_number} onChange={set('phone_number', formatPhoneInput)} />
          </label>
          <label>Email (optional)<input name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} /></label>
          <label>
            Referral code (optional)
            <Suspense fallback={<ReferralBox />}><ReferralInput /></Suspense>
          </label>
          <label className="chk">
            <input type="checkbox" required />
            <span>I am 18 or older and I agree to the <a href="/terms">Terms of Service</a> and <a href="/privacy">Privacy Policy</a>.</span>
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy} aria-busy={busy}>Create my account →</button>
        </form>
        <div className="calm"><span><SiteIcon name="lock" />Your PIN stays yours</span><span><SiteIcon name="bolt" />Takes a few minutes</span><span><SiteIcon name="check" />Free to open</span></div>
        <p style={{ marginTop: 22 }}>Already have an account? <a href="/login">Log in</a></p>
        <SafetyNote />
      </AuthColumn>
    </>
  );
}
