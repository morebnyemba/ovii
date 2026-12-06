'use client';

import { useEffect, useRef, useState } from 'react';
import { SiteIcon } from './SiteIcon';
import { AuthColumn, PageIntro, SafetyNote } from './SiteChrome';

const RESEND_SECONDS = 30;

/**
 * The design's verify.html, used as step 2 of login and register (the live
 * flow verifies the code on the same route, so there is no /verify page).
 */
export function OtpStep({
  onVerify,
  onResend,
  onChangeNumber,
}: {
  onVerify: (code: string) => Promise<string | null>; // resolves to an error message, or null on success
  onResend: () => Promise<string | null>;
  onChangeNumber: () => void;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_SECONDS);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError('Please enter the 6-digit code');
    setBusy(true);
    setError(null);
    const err = await onVerify(code);
    // On success the page navigates away; stay busy so the button can't be pressed twice.
    if (err) {
      setError(err);
      setBusy(false);
    }
  };

  const resend = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (countdown > 0 || busy) return;
    setError(null);
    const err = await onResend();
    if (err) setError(err);
    else setCountdown(RESEND_SECONDS);
  };

  return (
    <>
      <PageIntro eyebrow="Verification" title="Verify it’s" accent="you." sub="Enter the 6-digit code we sent to your phone." />
      <AuthColumn>
        <div className="ring sm"><SiteIcon name="shieldCheck" /></div>
        <form className="f" noValidate onSubmit={submit}>
          <label>
            One-time code
            <input
              ref={input}
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              required
              value={code}
              aria-invalid={error ? true : undefined}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy} aria-busy={busy}>Verify →</button>
        </form>
        <div className="calm"><span><SiteIcon name="timer" />Codes expire quickly, so use it now</span></div>
        <p style={{ marginTop: 22 }}>
          Didn’t get a code?{' '}
          {countdown > 0 ? <span>Resend in {countdown}s</span> : <a href="#" onClick={resend}>Resend</a>}
        </p>
        <p><a href="#" onClick={(e) => { e.preventDefault(); onChangeNumber(); }}>Use a different number</a></p>
        <SafetyNote />
      </AuthColumn>
    </>
  );
}
