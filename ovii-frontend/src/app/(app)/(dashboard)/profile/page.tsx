'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck, CalendarDays, ChevronRight, Gift, Mail, MapPin, Pencil, Phone, ShieldCheck, UserRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useUserStore, type User } from '@/lib/store/useUserStore';
import { getErrorMessage } from '@/lib/errors';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const LEVELS = ['Phone verified', 'Identity verified', 'Address verified', 'Fully verified'];

type AddressForm = Pick<User, 'address_line_1' | 'address_line_2' | 'city' | 'postal_code'> & { country: string };

function countryCode(c: User['country']): string {
  if (!c) return '';
  return typeof c === 'string' ? c : c.code ?? '';
}
function countryName(c: User['country']): string {
  if (!c) return '';
  return typeof c === 'string' ? c : c.name || c.code;
}

function toForm(user: User): AddressForm {
  return {
    address_line_1: user.address_line_1 ?? '',
    address_line_2: user.address_line_2 ?? '',
    city: user.city ?? '',
    postal_code: user.postal_code ?? '',
    country: countryCode(user.country),
  };
}

function Field({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className={cn('truncate font-medium', value ? 'text-foreground' : 'text-muted-foreground')}>{value || 'Not set'}</dd>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, _hasHydrated, updateUser } = useUserStore();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<AddressForm | null>(null);
  const [saving, setSaving] = useState(false);

  if (!_hasHydrated || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-48" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl lg:col-span-2" />
        </div>
      </div>
    );
  }

  const level = Number(user.verification_level ?? 0);
  const fullName = `${user.first_name} ${user.last_name}`.trim() || 'Your account';
  const initials = `${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase() || 'O';
  const address = [user.address_line_1, user.address_line_2, user.city, user.postal_code, countryName(user.country)]
    .filter(Boolean)
    .join(', ');

  const startEdit = () => {
    setForm(toForm(user));
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      // Only the fields the API allows users to change.
      await updateUser({
        address_line_1: form.address_line_1.trim(),
        address_line_2: form.address_line_2.trim(),
        city: form.city.trim(),
        postal_code: form.postal_code.trim(),
        ...(form.country.trim() ? { country: form.country.trim().toUpperCase() } : {}),
      });
      toast.success('Address updated');
      setEditing(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update your address.'));
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof AddressForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => (f ? { ...f, [key]: e.target.value } : f));

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Your personal details and account security." />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Identity card */}
        <section className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-foreground shadow-card-hover">
          <div className="flex flex-col items-center text-center">
            {user.profile_picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.profile_picture} alt="" className="size-24 rounded-3xl object-cover ring-4 ring-foreground/15" />
            ) : (
              <span className="flex size-24 items-center justify-center rounded-3xl bg-gradient-to-br from-ovii-mint to-ovii-mint-dark text-3xl font-bold text-primary-foreground ring-4 ring-foreground/15">
                {initials}
              </span>
            )}
            <h2 className="mt-4 text-xl font-bold">{fullName}</h2>
            <p className="text-sm tabular-nums text-foreground/70">{user.phone_number}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-foreground/10 px-3 py-1 text-xs font-semibold text-ovii-mint">
              <BadgeCheck className="size-3.5" /> {LEVELS[level] ?? `Level ${level}`}
            </span>
          </div>

          {/* Verification progress */}
          <div className="mt-6">
            <div className="flex justify-between text-xs text-foreground/60">
              <span>Verification</span>
              <span>Level {level} of 3</span>
            </div>
            <div className="mt-2 flex gap-1.5">
              {[1, 2, 3].map((l) => (
                <span key={l} className={cn('h-1.5 flex-1 rounded-full', l <= level ? 'bg-ovii-gold' : 'bg-foreground/15')} />
              ))}
            </div>
            {level < 3 && (
              <Button asChild variant="glass" size="sm" className="mt-4 w-full">
                <Link href="/kyc">Raise your limits</Link>
              </Button>
            )}
          </div>
        </section>

        <div className="space-y-6 lg:col-span-2">
          {/* Personal details (read-only: verified identity data changes go through support/KYC) */}
          <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
            <h3 className="font-semibold text-foreground">Personal details</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">These are tied to your verified identity. Contact support to change them.</p>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field icon={UserRound} label="Full name" value={fullName} />
              <Field icon={Phone} label="Phone number" value={<span className="tabular-nums">{user.phone_number}</span>} />
              <Field icon={Mail} label="Email" value={user.email} />
              <Field
                icon={CalendarDays}
                label="Date of birth"
                value={user.date_of_birth ? new Date(user.date_of_birth).toLocaleDateString(undefined, { dateStyle: 'long' }) : null}
              />
              <Field
                icon={CalendarDays}
                label="Member since"
                value={user.date_joined ? new Date(user.date_joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null}
              />
              <Field icon={ShieldCheck} label="Account" value={user.is_active === false ? 'Inactive' : 'Active'} />
            </dl>
          </section>

          {/* Address (editable) */}
          <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-foreground">Address</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">Used for verification and statements.</p>
              </div>
              {!editing && (
                <Button variant="outline" size="sm" onClick={startEdit}>
                  <Pencil /> Edit
                </Button>
              )}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {editing && form ? (
                <motion.form
                  key="edit"
                  onSubmit={save}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="mt-5 grid gap-4 sm:grid-cols-2"
                >
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="a1">Street address</Label>
                    <Input id="a1" value={form.address_line_1} onChange={set('address_line_1')} autoComplete="address-line1" />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="a2">Apartment, suite <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <Input id="a2" value={form.address_line_2} onChange={set('address_line_2')} autoComplete="address-line2" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" value={form.city} onChange={set('city')} autoComplete="address-level2" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pc">Postal code</Label>
                    <Input id="pc" value={form.postal_code} onChange={set('postal_code')} autoComplete="postal-code" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">Country code</Label>
                    <Input id="country" value={form.country} onChange={set('country')} maxLength={2} placeholder="ZW" className="uppercase" autoComplete="country" />
                  </div>
                  <div className="flex items-end gap-2 sm:justify-end">
                    <Button type="button" variant="ghost" onClick={() => setEditing(false)} disabled={saving}>Cancel</Button>
                    <Button type="submit" variant="gold" loading={saving}>Save address</Button>
                  </div>
                </motion.form>
              ) : (
                <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-5">
                  <Field icon={MapPin} label="Home address" value={address} />
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Shortcuts */}
          <section className="rounded-3xl border border-border/70 bg-card p-2 shadow-card">
            {[
              { href: '/kyc', icon: ShieldCheck, label: 'Verification & limits', sub: LEVELS[level] ?? '' },
              { href: '/referrals', icon: Gift, label: 'Invite friends', sub: 'Earn rewards when they join' },
            ].map((s) => (
              <Link key={s.href} href={s.href} className="group flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-secondary/70">
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-foreground"><s.icon className="size-[18px]" /></span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{s.label}</span>
                  <span className="block text-xs text-muted-foreground">{s.sub}</span>
                </span>
                {s.href === '/kyc' && level < 3 && <Badge variant="gold">Upgrade</Badge>}
                <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
