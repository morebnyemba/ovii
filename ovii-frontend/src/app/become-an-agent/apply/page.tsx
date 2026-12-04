'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, Building2, Check, FileUp, FileText, MapPin, UserRound, X } from 'lucide-react';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useUserStore } from '@/lib/store/useUserStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/layout/Logo';
import { cn } from '@/lib/utils';

type Field = 'business_name' | 'location' | 'business_address' | 'business_registration_number';
const STEPS = ['Business', 'Documents'];
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'application/pdf,image/jpeg,image/png';

function FilePicker({ label, hint, file, onChange }: { label: string; hint: string; file: File | null; onChange: (f: File | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <p className="text-sm font-medium">{label} <span className="font-normal text-muted-foreground">(optional)</span></p>
      <input
        ref={ref}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          if (f && f.size > MAX_BYTES) {
            setErr('File is over 5 MB.');
            return;
          }
          setErr(null);
          onChange(f);
        }}
      />
      {file ? (
        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-border bg-secondary/60 p-3">
          <FileText className="size-5 text-ovii-indigo" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{file.name}</span>
          <button type="button" onClick={() => onChange(null)} className="rounded-lg p-1 text-muted-foreground hover:bg-card" aria-label={`Remove ${label}`}>
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} className="mt-2 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-border p-4 text-left transition-colors hover:border-ovii-gold/60 hover:bg-secondary/50">
          <FileUp className="size-5 text-muted-foreground" />
          <span>
            <span className="block text-sm font-semibold">Choose file</span>
            <span className="block text-xs text-muted-foreground">{hint}</span>
          </span>
        </button>
      )}
      {err && <p className="mt-1 text-xs font-medium text-destructive">{err}</p>}
    </div>
  );
}

export default function AgentApplyPage() {
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated, fetchUser } = useUserStore();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Record<Field, string>>({ business_name: '', location: '', business_address: '', business_registration_number: '' });
  const [regDoc, setRegDoc] = useState<File | null>(null);
  const [addressDoc, setAddressDoc] = useState<File | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Wait for the persisted session to load before deciding the user is signed out.
  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) router.replace('/login?redirect=/become-an-agent/apply');
  }, [_hasHydrated, isAuthenticated, router]);

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (form.business_name.trim().length < 2) errs.business_name = 'Enter your business or shop name.';
    if (!form.location.trim()) errs.location = 'Enter the town or area you operate in.';
    setErrors(errs);
    if (!Object.keys(errs).length) setStep(1);
  };

  const submit = async () => {
    setLoading(true);
    setSubmitError(null);
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => v.trim() && data.append(k, v.trim()));
    if (regDoc) data.append('business_registration_document', regDoc);
    if (addressDoc) data.append('proof_of_address_document', addressDoc);
    try {
      await api.post('/agents/onboarding/', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchUser();
      router.push('/agents/pending-approval');
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Could not submit your application.'));
    } finally {
      setLoading(false);
    }
  };

  const blocked = user?.role === 'AGENT' || user?.role === 'MERCHANT';

  const field = (k: Field, label: string, Icon: React.ComponentType<{ className?: string }>, placeholder: string, optional = false) => (
    <div className="space-y-2">
      <Label htmlFor={k}>{label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}</Label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input id={k} value={form[k]} onChange={set(k)} placeholder={placeholder} className="pl-10" aria-invalid={!!errors[k] || undefined} />
      </div>
      {errors[k] && <p className="text-xs font-medium text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <main className="bg-ovii-hero flex min-h-dvh items-center justify-center px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg rounded-3xl bg-card p-6 shadow-2xl sm:p-9">
        <div className="flex items-center justify-between">
          <Logo tone="dark" />
          <Link href="/become-an-agent" className="text-sm font-semibold text-muted-foreground hover:text-foreground">Cancel</Link>
        </div>
        <h1 className="mt-6 text-2xl font-bold text-ovii-indigo">Become an Ovii agent</h1>
        <p className="mt-1 text-sm text-muted-foreground">Takes about 2 minutes. We review applications within 1–3 business days.</p>

        {blocked ? (
          <div className="mt-6 rounded-2xl bg-secondary p-4 text-sm">
            {user?.role === 'AGENT' ? 'You’ve already applied to be an agent.' : 'Merchant accounts can’t also be agents.'}{' '}
            <Link href={user?.role === 'AGENT' ? '/agents' : '/merchants'} className="font-semibold underline">Go to your dashboard</Link>
          </div>
        ) : (
          <>
            {/* Applicant (from the signed-in account) */}
            {user && (
              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-secondary/70 p-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-card text-ovii-indigo"><UserRound className="size-5" /></span>
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold">{`${user.first_name} ${user.last_name}`.trim()}</span>
                  <span className="block tabular-nums text-muted-foreground">{user.phone_number}</span>
                </span>
              </div>
            )}

            <ol className="mt-6 flex gap-2" aria-label="Progress">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-1 flex-col gap-1.5">
                  <span className={cn('h-1.5 rounded-full transition-colors', i <= step ? 'bg-ovii-gold' : 'bg-border')} />
                  <span className={cn('text-xs font-medium', i <= step ? 'text-ovii-indigo' : 'text-muted-foreground')}>{s}</span>
                </li>
              ))}
            </ol>

            <AnimatePresence mode="wait" initial={false}>
              {step === 0 ? (
                <motion.form key="b" noValidate onSubmit={next} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="mt-6 space-y-4">
                  {field('business_name', 'Business name', Building2, 'e.g. Chipo’s General Dealer')}
                  {field('location', 'Town / area', MapPin, 'e.g. Mbare, Harare')}
                  {field('business_address', 'Street address', MapPin, 'Shop number and street', true)}
                  {field('business_registration_number', 'Registration number', FileText, 'If your business is registered', true)}
                  <Button type="submit" variant="gold" size="lg" block>Continue <ArrowRight /></Button>
                </motion.form>
              ) : (
                <motion.div key="d" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="mt-6 space-y-5">
                  <FilePicker label="Business registration" hint="PDF, JPG or PNG · up to 5 MB" file={regDoc} onChange={setRegDoc} />
                  <FilePicker label="Proof of address" hint="Utility bill or lease · up to 5 MB" file={addressDoc} onChange={setAddressDoc} />
                  <p className="flex items-start gap-2 text-xs text-muted-foreground"><Check className="mt-0.5 size-3.5 text-success" /> Documents speed up approval but you can submit without them.</p>
                  {submitError && (
                    <p role="alert" className="flex items-start gap-2 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="mt-0.5 size-4 shrink-0" /> {submitError}</p>
                  )}
                  <div className="flex gap-3">
                    <Button variant="outline" size="lg" onClick={() => setStep(0)} disabled={loading}><ArrowLeft /> Back</Button>
                    <Button variant="gold" size="lg" className="flex-1" onClick={submit} loading={loading}>Submit application</Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </motion.div>
    </main>
  );
}
