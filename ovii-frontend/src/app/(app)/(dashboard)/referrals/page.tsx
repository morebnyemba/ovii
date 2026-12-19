'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Clock, Copy, Gift, MessageCircle, Share2, Sparkles, UserPlus, Users, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { unwrapList } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney, formatRelativeTime } from '@/lib/format';
import { useUserStore } from '@/lib/store/useUserStore';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';

/** Mirrors REFERRAL_BONUS_REFERRER / REFERRAL_BONUS_REFERRED in backend settings. */
const BONUS_YOU = '5.00';
const BONUS_FRIEND = '2.00';

interface ReferralStats {
  referral_code: string | null;
  total_referrals: number;
  credited_referrals: number;
  pending_referrals: number;
  total_earnings: number | string;
}

interface Referral {
  id: number;
  referred_phone: string;
  referred_name: string;
  referrer_bonus: string;
  bonus_status: 'PENDING' | 'CREDITED' | 'EXPIRED';
  created_at: string;
}

const HOW = [
  { icon: Share2, title: 'Share your link', body: 'Send it on WhatsApp, SMS or anywhere.' },
  { icon: UserPlus, title: 'Friend joins', body: `They sign up with your code and get ${formatMoney(BONUS_FRIEND, 'USD')}.` },
  { icon: Wallet, title: 'You get paid', body: `${formatMoney(BONUS_YOU, 'USD')} lands in your wallet once they’re active.` },
];

export default function ReferralsPage() {
  const { _hasHydrated, isAuthenticated, wallet } = useUserStore();
  const currency = wallet?.currency ?? 'USD';
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([api.get('/users/me/referrals/stats/'), api.get('/users/me/referrals/')]);
      setStats(s.data);
      setReferrals(unwrapList<Referral>(r.data));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load your referrals.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (_hasHydrated && isAuthenticated) load();
  }, [_hasHydrated, isAuthenticated, load]);

  const code = stats?.referral_code ?? null;
  const link = code && typeof window !== 'undefined' ? `${window.location.origin}/register?ref=${encodeURIComponent(code)}` : '';
  const message = `Join me on Ovii — send, receive and pay instantly. Sign up with my code ${code} and get ${formatMoney(BONUS_FRIEND, currency)}: ${link}`;

  const generate = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post('/users/me/referral-code/generate/');
      setStats((prev) => (prev ? { ...prev, referral_code: data.referral_code } : prev));
      toast.success('Your referral code is ready');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setGenerating(false);
    }
  };

  const copy = async (what: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(what === 'code' ? code ?? '' : link);
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      toast.error('Could not copy');
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Join Ovii', text: message });
        return;
      } catch {
        /* cancelled */
      }
    }
    copy('link');
  };

  if (!_hasHydrated || loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 rounded-3xl" />
        <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Rewards" description="Invite friends to Ovii and you both get paid." />

      {/* Hero */}
      <section className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-6 text-foreground shadow-card-hover sm:p-8">
        <motion.div
          aria-hidden
          className="absolute -right-4 -top-4 leading-none opacity-[0.06] sm:-right-6 sm:-top-6 sm:opacity-10"
          animate={{ rotate: [0, 8, -6, 0] }}
          transition={{ duration: 6, repeat: Infinity }}
        >
          <Gift className="size-28 sm:size-40" />
        </motion.div>
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-sm font-medium text-ovii-mint">Referral rewards</p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              You get <span className="text-gradient-gold">{formatMoney(BONUS_YOU, currency)}</span>,<br className="hidden sm:block" /> they get {formatMoney(BONUS_FRIEND, currency)}
            </h2>
          </div>

          {code ? (
            <div className="rounded-2xl bg-foreground/10 p-4 backdrop-blur-sm md:min-w-72">
              <p className="text-xs text-foreground/60">Your code</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <span className="font-mono text-2xl font-bold tracking-[0.2em]">{code}</span>
                <button type="button" onClick={() => copy('code')} className="rounded-lg p-2 text-foreground/80 transition-colors hover:bg-foreground/10" aria-label="Copy code">
                  {copied === 'code' ? <Check className="size-5 text-ovii-mint" /> : <Copy className="size-5" />}
                </button>
              </div>
            </div>
          ) : (
            <Button variant="gold" size="lg" onClick={generate} loading={generating}>
              <Sparkles /> Get my code
            </Button>
          )}
        </div>

        {code && (
          <div className="relative mt-6 flex flex-wrap gap-3">
            <Button variant="gold" onClick={share}><Share2 /> Share invite</Button>
            <Button asChild variant="glass">
              <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> WhatsApp</a>
            </Button>
            <Button variant="glass" onClick={() => copy('link')}>
              {copied === 'link' ? <Check className="text-ovii-mint" /> : <Copy />} {copied === 'link' ? 'Link copied' : 'Copy link'}
            </Button>
          </div>
        )}
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: Users, label: 'Invited', value: stats?.total_referrals ?? 0 },
          { icon: CheckCircle2, label: 'Rewarded', value: stats?.credited_referrals ?? 0 },
          { icon: Clock, label: 'Pending', value: stats?.pending_referrals ?? 0 },
          { icon: Wallet, label: 'Earned', value: formatMoney(String(stats?.total_earnings ?? '0'), currency) },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border/70 bg-card p-4 shadow-card"
          >
            <s.icon className="size-5 text-ovii-mint-dark" />
            <p className="mt-3 text-2xl font-bold tabular-nums text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* How it works */}
        <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6 lg:col-span-2">
          <h3 className="font-semibold text-foreground">How it works</h3>
          <ol className="mt-4 space-y-4">
            {HOW.map((h, i) => (
              <li key={h.title} className="flex gap-3">
                <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-ovii-gold/15 text-foreground">
                  <h.icon className="size-[18px]" />
                  <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{i + 1}</span>
                </span>
                <span>
                  <span className="block text-sm font-semibold">{h.title}</span>
                  <span className="block text-sm text-muted-foreground">{h.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Friends */}
        <section className="rounded-3xl border border-border/70 bg-card p-5 shadow-card sm:p-6 lg:col-span-3">
          <h3 className="font-semibold text-foreground">Your invites</h3>
          {referrals.length === 0 ? (
            <EmptyState icon={UserPlus} title="No invites yet" description="Friends who join with your code will show up here." className="py-8" />
          ) : (
            <ul className="mt-3 divide-y divide-border/60">
              {referrals.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-sm font-bold text-foreground">
                    {(r.referred_name || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.referred_name || r.referred_phone}</span>
                    <span className="block text-xs text-muted-foreground">Joined {formatRelativeTime(r.created_at)}</span>
                  </span>
                  {r.bonus_status === 'CREDITED' ? (
                    <Badge variant="success">+{formatMoney(r.referrer_bonus, currency)}</Badge>
                  ) : r.bonus_status === 'PENDING' ? (
                    <Badge variant="warning">Pending</Badge>
                  ) : (
                    <Badge>Expired</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
