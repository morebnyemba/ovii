'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { useUserStore } from '@/lib/store/useUserStore';
import { AuthColumn, PageIntro, SafetyNote } from '@/components/site/SiteChrome';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'application/pdf,image/jpeg,image/png';

type Field = 'business_name' | 'business_registration_number' | 'business_address' | 'location';
type DocField = 'business_registration_document' | 'proof_of_address_document';

export default function AgentApplyPage() {
  const { user, isAuthenticated, _hasHydrated, fetchUser } = useUserStore();
  const router = useRouter();
  const [form, setForm] = useState<Record<Field, string>>({ business_name: '', business_registration_number: '', business_address: '', location: '' });
  const [docs, setDocs] = useState<Partial<Record<DocField, File>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Wait for the persisted session to load before deciding the user is signed out.
  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) router.replace('/login?redirect=/become-an-agent/apply');
  }, [_hasHydrated, isAuthenticated, router]);

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setDoc = (k: DocField) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size > MAX_BYTES) {
      e.target.value = '';
      setError('File is over 5 MB.');
      return;
    }
    setError(null);
    setDocs((d) => ({ ...d, [k]: file }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => v.trim() && data.append(k, v.trim()));
    Object.entries(docs).forEach(([k, f]) => f && data.append(k, f));
    try {
      await api.post('/agents/onboarding/', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchUser();
      router.push('/agents/pending-approval');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not submit your application.'));
      setBusy(false);
    }
  };

  const blocked = user?.role === 'AGENT' || user?.role === 'MERCHANT';

  return (
    <>
      <PageIntro eyebrow="Ovii agents" title="Apply to be an" accent="agent." sub="Tell us about your shop. We review every application." />
      <AuthColumn>
        {!user ? null : blocked ? (
          <p>
            {user.role === 'AGENT' ? 'You’ve already applied to be an agent.' : 'Merchant accounts can’t also be agents.'}{' '}
            <a href={user.role === 'AGENT' ? '/agents' : '/merchants'}>Go to your dashboard</a>
          </p>
        ) : (
          <form className="f" onSubmit={submit}>
            <label>Business or shop name<input name="business_name" type="text" required minLength={2} value={form.business_name} onChange={set('business_name')} /></label>
            <label>Registration number (helps approval)<input name="business_registration_number" type="text" value={form.business_registration_number} onChange={set('business_registration_number')} /></label>
            <label>Shop address<input name="business_address" type="text" autoComplete="street-address" required value={form.business_address} onChange={set('business_address')} /></label>
            <label>Town or city<input name="location" type="text" autoComplete="address-level2" required value={form.location} onChange={set('location')} /></label>
            <label>
              Phone
              {/* The application is tied to the signed-in account's number. */}
              <input type="tel" value={user.phone_number ?? ''} readOnly aria-readonly="true" />
            </label>
            <label>Business registration document (helps approval)<input name="business_registration_document" type="file" accept={ACCEPT} onChange={setDoc('business_registration_document')} /></label>
            <label>Proof of address (helps approval)<input name="proof_of_address_document" type="file" accept={ACCEPT} onChange={setDoc('proof_of_address_document')} /></label>
            <label className="chk"><input type="checkbox" required /><span>I accept the <a href="/agent-terms">Agent Terms</a>.</span></label>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="btn" type="submit" disabled={busy} aria-busy={busy}>Apply →</button>
          </form>
        )}
        <SafetyNote />
      </AuthColumn>
    </>
  );
}
