'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatPhoneInput, PHONE_HINT, toE164 } from '@/lib/phone';
import { useUserStore } from '@/lib/store/useUserStore';
import { useCsrf } from '@/hooks/useCsrf';
import { OtpStep } from '@/components/site/OtpStep';
import { SiteIcon } from '@/components/site/SiteIcon';
import { AuthColumn, PageIntro, SafetyNote } from '@/components/site/SiteChrome';

/** Only same-origin relative paths, so ?redirect= can't become an open redirect. */
function safeRedirect(value: string | null): string | null {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : null;
}

// No useSearchParams: it would make the form render only after the JS loads.
// ?redirect= is read from the URL at the moment it is needed.
export default function LoginPage() {
  useCsrf();
  const router = useRouter();
  const { login } = useUserStore();
  const [phone, setPhone] = useState('');
  const [requestId, setRequestId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const requestCode = async (): Promise<string | null> => {
    const e164 = toE164(phone);
    if (!e164) return PHONE_HINT;
    try {
      const { data } = await api.post('/users/otp/request/', { phone_number: e164 });
      setRequestId(data.request_id);
      return null;
    } catch (err) {
      return getErrorMessage(err);
    }
  };

  const submitPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(await requestCode());
    setBusy(false);
  };

  const verify = async (code: string): Promise<string | null> => {
    try {
      const { data } = await api.post('/users/auth/login/', { request_id: requestId, code });
      await login(data.user, data.tokens.access, data.tokens.refresh);
      const role = useUserStore.getState().user?.role;
      // The dashboard is a different root layout, so this is a full page load.
      router.push(safeRedirect(new URLSearchParams(window.location.search).get('redirect')) ?? (role === 'AGENT' ? '/agents' : '/dashboard'));
      return null;
    } catch (err) {
      return getErrorMessage(err);
    }
  };

  if (requestId) {
    return <OtpStep onVerify={verify} onResend={requestCode} onChangeNumber={() => setRequestId(null)} />;
  }

  return (
    <>
      <PageIntro eyebrow="Log in" title="Welcome" accent="back." sub="Good to see you. Pick up where you left off." />
      <AuthColumn>
        <div className="ring sm"><SiteIcon name="signIn" /></div>
        <form className="f" noValidate onSubmit={submitPhone}>
          <label>
            Mobile number
            <input
              name="phone_number"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="+263 771 234 567"
              required
              value={phone}
              aria-invalid={error ? true : undefined}
              onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            />
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy} aria-busy={busy}>Log in →</button>
        </form>
        <div className="calm"><span><SiteIcon name="lock" />Ovii never asks for your PIN</span></div>
        <p style={{ marginTop: 22 }}>New to Ovii? <a href="/register">Open an account</a></p>
        <SafetyNote />
      </AuthColumn>
    </>
  );
}
