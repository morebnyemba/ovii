'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import Cookies from 'js-cookie';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useUserStore } from '@/lib/store/useUserStore';
import { PinInput } from '@/components/ui/pin-input';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/layout/Logo';

const WEAK = new Set(['0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', '1234', '4321', '1212', '0123']);

type Stage = 'create' | 'confirm' | 'done';

export default function SetPinPage() {
  const router = useRouter();
  const { user, fetchUser, _hasHydrated } = useUserStore();
  const [stage, setStage] = useState<Stage>('create');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!user) router.replace('/login');
    else if (user.has_set_pin && stage !== 'done') router.replace('/dashboard');
  }, [user, _hasHydrated, router, stage]);

  const fail = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const onCreated = (value: string) => {
    if (WEAK.has(value)) {
      fail('That PIN is too easy to guess. Try another.');
      setPin('');
      return;
    }
    setError(null);
    setStage('confirm');
  };

  const submit = async (value = confirmPin) => {
    if (value.length !== 4 || loading) return;
    if (value !== pin) {
      fail('PINs don’t match. Try again.');
      setConfirmPin('');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/users/me/set-pin/', { pin, pin_confirmation: value });
      const tokens = data?.tokens as { access?: string; refresh?: string } | undefined;
      if (tokens?.access) {
        // Keep the store and cookies in sync with the re-issued tokens.
        useUserStore.setState((s) => ({ accessToken: tokens.access!, refreshToken: tokens.refresh ?? s.refreshToken }));
        const secure = process.env.NODE_ENV === 'production';
        Cookies.set('access_token', tokens.access, { expires: 1, secure });
        if (tokens.refresh) Cookies.set('refresh_token', tokens.refresh, { expires: 7, secure });
      }
      await fetchUser(); // has_set_pin is now true
      setStage('done');
      setTimeout(() => router.push('/dashboard'), 1400);
    } catch (err) {
      setConfirmPin('');
      fail(getErrorMessage(err, 'Could not set your PIN.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-ovii-hero flex min-h-dvh items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-3xl bg-card p-7 shadow-2xl sm:p-9"
      >
        <Logo tone="dark" />

        <AnimatePresence mode="wait" initial={false}>
          {stage === 'done' ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-6 text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 15 }} className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-success/12 text-success">
                <CheckCircle2 className="size-10" />
              </motion.div>
              <h1 className="text-2xl font-bold text-ovii-indigo">PIN set</h1>
              <p className="mt-1 text-muted-foreground">Taking you to your wallet…</p>
            </motion.div>
          ) : (
            <motion.div key={stage} initial={{ opacity: 0, x: stage === 'confirm' ? 24 : -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: stage === 'confirm' ? -24 : 24 }}>
              <div className="mt-6 flex size-14 items-center justify-center rounded-2xl bg-ovii-gold/20 text-ovii-indigo">
                <Lock className="size-6" />
              </div>
              <h1 className="mt-4 text-2xl font-bold text-ovii-indigo">{stage === 'create' ? 'Create your PIN' : 'Confirm your PIN'}</h1>
              <p className="mt-1 text-muted-foreground">
                {stage === 'create' ? 'You’ll use these 4 digits to approve every payment.' : 'Enter the same 4 digits again.'}
              </p>

              <motion.div key={shakeKey} animate={shakeKey ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }} className="mt-8">
                {stage === 'create' ? (
                  <PinInput value={pin} onChange={(v) => { setPin(v); if (error) setError(null); }} onComplete={onCreated} invalid={!!error} autoFocus aria-label="New PIN" />
                ) : (
                  <PinInput value={confirmPin} onChange={(v) => { setConfirmPin(v); if (error) setError(null); }} onComplete={(v) => submit(v)} invalid={!!error} disabled={loading} autoFocus aria-label="Confirm PIN" />
                )}
              </motion.div>

              <div className="mt-4 min-h-12" aria-live="polite">
                {error && (
                  <p role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
                  </p>
                )}
              </div>

              {stage === 'confirm' ? (
                <div className="flex gap-3">
                  <Button variant="outline" size="lg" onClick={() => { setStage('create'); setPin(''); setConfirmPin(''); setError(null); }} disabled={loading}>
                    <ArrowLeft /> Back
                  </Button>
                  <Button variant="gold" size="lg" className="flex-1" disabled={confirmPin.length !== 4} loading={loading} onClick={() => submit()}>
                    Set PIN
                  </Button>
                </div>
              ) : (
                <Button variant="gold" size="lg" block disabled={pin.length !== 4} onClick={() => onCreated(pin)}>
                  Continue
                </Button>
              )}

              <ul className="mt-6 space-y-1.5 text-xs text-muted-foreground">
                <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-success" /> Stored encrypted — not even Ovii can see it</li>
                <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-success" /> Avoid birthdays and repeated digits</li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </main>
  );
}
