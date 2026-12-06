'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Phone, Plus, Search, Send, Trash2, UserRound, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUserStore } from '@/lib/store/useUserStore';
import { useBeneficiaryStore, type Beneficiary } from '@/lib/store/useBeneficiaryStore';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';

const EMPTY: Beneficiary[] = [];
const PHONE_RE = /^\+?\d{9,15}$/;

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
}

const AVATAR_TINTS = ['bg-ovii-gold/20 text-ovii-indigo', 'bg-ovii-mint/20 text-ovii-indigo', 'bg-ovii-coral/15 text-ovii-coral-dark', 'bg-ovii-indigo/10 text-ovii-indigo'];
function tint(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_TINTS[h % AVATAR_TINTS.length];
}

function sendHref(phone: string) {
  return `/send?${new URLSearchParams({ to: phone }).toString()}`;
}

export default function BeneficiariesPage() {
  const { user, transactions } = useUserStore();
  const userId = user?.id ?? 'anon';
  const list = useBeneficiaryStore((s) => s.byUser[String(userId)] ?? EMPTY);
  const add = useBeneficiaryStore((s) => s.add);
  const remove = useBeneficiaryStore((s) => s.remove);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  // People you've sent to recently who aren't saved yet.
  const suggestions = useMemo(() => {
    const saved = new Set(list.map((b) => b.phone));
    const seen = new Set<string>();
    const out: string[] = [];
    for (const tx of transactions ?? []) {
      if (tx.sender !== user?.phone_number || !tx.receiver || tx.transaction_type !== 'Transfer') continue;
      if (saved.has(tx.receiver) || seen.has(tx.receiver)) continue;
      seen.add(tx.receiver);
      out.push(tx.receiver);
      if (out.length === 4) break;
    }
    return out;
  }, [transactions, list, user?.phone_number]);

  const filtered = list.filter(
    (b) => !query || b.name.toLowerCase().includes(query.toLowerCase()) || b.phone.includes(query.replace(/\s/g, ''))
  );

  const openAdd = (prefillPhone = '') => {
    setName('');
    setPhone(prefillPhone);
    setErrors({});
    setOpen(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = phone.replace(/[\s-]/g, '');
    const errs: typeof errors = {};
    if (!name.trim()) errs.name = 'Enter a name.';
    if (!PHONE_RE.test(normalized)) errs.phone = 'Enter a valid phone number, e.g. +263771234567.';
    else if (list.some((b) => b.phone === normalized)) errs.phone = 'This number is already saved.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    add(userId, { name: name.trim(), phone: normalized });
    toast.success(`${name.trim()} saved`);
    setOpen(false);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Beneficiaries"
        description="People you pay often, one tap away."
        actions={
          <Button variant="gold" onClick={() => openAdd()}>
            <Plus /> Add person
          </Button>
        }
      />

      {suggestions.length > 0 && (
        <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <History className="size-4" /> Recently paid
          </h2>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => openAdd(p)}
                className="inline-flex items-center gap-2 rounded-full border border-dashed border-border px-3 py-1.5 text-sm font-medium tabular-nums transition-colors hover:border-ovii-gold hover:bg-ovii-gold/10"
              >
                <Plus className="size-3.5" /> {p}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-3xl border border-border/70 bg-card shadow-card">
        {list.length > 0 && (
          <div className="border-b border-border p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or number" className="pl-10" aria-label="Search beneficiaries" />
            </div>
          </div>
        )}

        {list.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No saved people yet"
            description="Save friends, family and suppliers so sending money takes seconds."
            action={<Button variant="gold" onClick={() => openAdd()}><Plus /> Add your first</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Search} title="No matches" description={`Nobody matches “${query}”.`} />
        ) : (
          <ul className="divide-y divide-border/60 p-2">
            <AnimatePresence initial={false}>
              {filtered.map((b) => (
                <motion.li key={b.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 px-2 py-3">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${tint(b.phone)}`}>{initials(b.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-foreground">{b.name}</span>
                    <span className="block text-sm tabular-nums text-muted-foreground">{b.phone}</span>
                  </span>
                  <Button asChild variant="gold" size="sm">
                    <Link href={sendHref(b.phone)}><Send /> Send</Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${b.name}`}
                    onClick={() => {
                      remove(userId, b.id);
                      toast(`${b.name} removed`, { icon: <Trash2 className="size-4 text-muted-foreground" /> });
                    }}
                  >
                    <Trash2 className="text-muted-foreground" />
                  </Button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>
      <p className="text-center text-xs text-muted-foreground">Saved on this device.</p>

      <Modal open={open} onClose={() => setOpen(false)} title="Add a person" description="They need an Ovii account to receive money.">
        <form noValidate onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="b-name">Name</Label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="b-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mum, Tendai, Supplier" className="pl-10" autoFocus aria-invalid={!!errors.name || undefined} />
            </div>
            {errors.name && <p className="text-xs font-medium text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="b-phone">Phone number</Label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="b-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+263 77 123 4567" inputMode="tel" autoComplete="tel" className="pl-10 tabular-nums" aria-invalid={!!errors.phone || undefined} />
            </div>
            {errors.phone && <p className="text-xs font-medium text-destructive">{errors.phone}</p>}
          </div>
          <Button type="submit" variant="gold" size="lg" block>Save</Button>
        </form>
      </Modal>
    </div>
  );
}
