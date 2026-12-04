'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownToLine, ArrowRight, BadgeCheck, Banknote, Bell, Briefcase, Check, ChevronDown, Eye, Fingerprint,
  KeyRound, Lock, Receipt, Send, ShieldCheck, Smartphone, Store, UserPlus, Zap,
} from 'lucide-react';
import { PublicHeader } from '@/components/marketing/PublicHeader';
import { PublicFooter } from '@/components/marketing/PublicFooter';
import { HeroDevice } from '@/components/marketing/HeroDevice';
import { Reveal, Section, SectionHeading } from '@/components/marketing/Section';
import { Button } from '@/components/ui/button';
import { DAILY_SEND_LIMITS, VERIFICATION_LEVELS, formatLimit } from '@/lib/limits';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Content                                                                     */
/* -------------------------------------------------------------------------- */

const TRUST = [
  { icon: Fingerprint, title: 'PIN on every payment', body: 'Nothing leaves your wallet without your 4-digit PIN.' },
  { icon: Lock, title: 'Encrypted connections', body: 'Everything between your phone and Ovii travels over HTTPS.' },
  { icon: Eye, title: 'Fees before you pay', body: 'You see the fee and total before you confirm.' },
  { icon: Bell, title: 'Instant alerts', body: 'In-app and WhatsApp notifications for every movement.' },
];

const PRODUCTS = [
  {
    icon: Send, title: 'Send & receive instantly',
    body: 'Move money to anyone on Ovii using just their phone number. It arrives in seconds, with a receipt for both sides.',
    span: 'lg:col-span-2', featured: true,
  },
  { icon: Store, title: 'Pay merchants', body: 'Pay shops by their Ovii number, or approve a payment request with your PIN.' },
  { icon: Banknote, title: 'Cash in & cash out', body: 'Deposit or withdraw cash at Ovii agents in your neighbourhood.' },
  { icon: ArrowDownToLine, title: 'Request money', body: 'Share a link that opens Ovii with your details already filled in.' },
  { icon: Receipt, title: 'Clear records', body: 'Every transaction has a reference, a receipt and a timestamp you can rely on.', span: 'sm:col-span-2 lg:col-span-3' },
];

const STEPS = [
  { icon: Smartphone, title: 'Sign up with your phone', body: 'Enter your number and the one-time code we send you. No bank account needed.' },
  { icon: KeyRound, title: 'Create your PIN', body: 'Choose a 4-digit PIN. You’ll use it to approve every payment.' },
  { icon: Zap, title: 'Start moving money', body: 'Send, pay and cash out right away — verify your ID to raise your limits.' },
];

const SECURITY = [
  { icon: Fingerprint, title: 'Your PIN, your approval', body: 'Transfers, merchant payments and cash-outs all require your PIN. It’s stored encrypted — no one at Ovii can see it.' },
  { icon: ShieldCheck, title: 'Verified identities', body: 'Higher limits only unlock after our team reviews your ID and proof of address.' },
  { icon: Lock, title: 'Protected sessions', body: 'Short-lived sign-in tokens and encrypted connections keep your account locked down.' },
  { icon: Bell, title: 'Nothing happens silently', body: 'Every payment in or out triggers an instant notification, so you spot anything unusual straight away.' },
];

const NEVER = [
  'Ask for your PIN or one-time code by phone, SMS or WhatsApp',
  'Move money without your PIN',
  'Charge a fee you haven’t seen before confirming',
];

const VOICE = [
  'For the builder who wants to sell anywhere.',
  'For the side-hustler who needs to collect without friction.',
  'For the vendor who can’t wait three days to get paid.',
  'For everyone who rises early, hustles late and needs money to move right now.',
];

const FAQ = [
  {
    q: 'Do I need a bank account?',
    a: 'No. All you need is a phone number. Sign up with a one-time code, create your PIN and your wallet is ready.',
  },
  {
    q: 'How much does Ovii cost?',
    a: 'Opening an account is free. Where a transaction has a fee, Ovii shows it to you — along with the total — on the review screen before you enter your PIN. You are never charged a fee you haven’t seen.',
  },
  {
    q: 'How much can I send?',
    a: `Limits depend on how far you’ve verified your account: up to ${formatLimit(DAILY_SEND_LIMITS[1])} a day with a verified phone, ${formatLimit(DAILY_SEND_LIMITS[2])} once your ID is verified and ${formatLimit(DAILY_SEND_LIMITS[3])} with address verification. Limits apply to a rolling 24 hours.`,
  },
  {
    q: 'How do I get cash out?',
    a: 'Visit any Ovii agent, ask for their agent code, enter it with the amount in the Cash out screen and confirm with your PIN. The agent hands you the cash once they see the payment.',
  },
  {
    q: 'What if I send money to the wrong number?',
    a: 'Transfers are instant, so always check the name and number on the review screen before entering your PIN. If something goes wrong, contact Ovii support right away — our team can investigate and, where appropriate, reverse the transaction.',
  },
  {
    q: 'I forgot my PIN. What do I do?',
    a: 'Contact Ovii support. We’ll verify it’s really you before your PIN can be reset — and we will never ask you to tell us your current PIN.',
  },
];

/* -------------------------------------------------------------------------- */
/* Sections                                                                    */
/* -------------------------------------------------------------------------- */

function Hero() {
  return (
    <section className="bg-ovii-hero relative overflow-hidden text-white">
      <div className="bg-grid-faint pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" />
      {/* pt clears the fixed 4.5rem header; pb leaves room for the overlapping trust bar */}
      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-32 pt-32 sm:px-6 sm:pt-40 lg:grid-cols-[1.1fr_1fr] lg:pb-40">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80"
          >
            <span className="size-1.5 rounded-full bg-ovii-mint" /> Mobile money for Zimbabwe
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl"
          >
            Money that moves <span className="text-gradient-gold">as fast as you do.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-6 max-w-xl text-lg leading-relaxed text-white/75"
          >
            Send, receive and pay instantly with just your phone number. Every payment is protected by your PIN, and every fee is shown before you confirm.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-9 grid gap-3 sm:flex sm:flex-wrap"
          >
            <Button asChild variant="gold" size="xl">
              <Link href="/register">Open a free account <ArrowRight /></Link>
            </Button>
            <Button asChild variant="glass" size="xl">
              <Link href="/login">Log in</Link>
            </Button>
          </motion.div>
          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70"
          >
            {['No bank account needed', 'Free to open', 'Takes about 2 minutes'].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-ovii-mint" /> {t}</li>
            ))}
          </motion.ul>
        </div>
        <div className="lg:justify-self-end">
          <HeroDevice />
        </div>
      </div>
    </section>
  );
}

/** Overlaps the bottom of the hero so the two read as one composition. */
function TrustBar() {
  return (
    // flow-root stops the card's negative margin collapsing into this wrapper, so the
    // card overlaps the hero while the wrapper's white background starts below it.
    <div className="flow-root bg-white px-4 sm:px-6">
      <Reveal className="relative z-10 mx-auto -mt-20 grid max-w-6xl gap-px overflow-hidden rounded-3xl border border-border/70 bg-border/70 shadow-card-hover sm:grid-cols-2 lg:grid-cols-4">
        {TRUST.map((t) => (
          <div key={t.title} className="flex gap-3 bg-white p-5 sm:p-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ovii-indigo text-ovii-gold">
              <t.icon className="size-5" />
            </span>
            <span>
              <span className="block font-semibold text-ovii-indigo">{t.title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{t.body}</span>
            </span>
          </div>
        ))}
      </Reveal>
    </div>
  );
}

function Products() {
  return (
    <Section id="personal" tone="white" className="pt-20 sm:pt-24">
      <SectionHeading
        eyebrow="Personal"
        title="One wallet for every way you pay"
        lead="Everything you need to get paid, pay others and handle cash — in one secure app."
      />
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PRODUCTS.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.05} className={cn(p.span)}>
            <div
              className={cn(
                'group flex h-full flex-col rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover sm:p-7',
                p.featured ? 'bg-ovii-card-gradient border-transparent text-white' : 'border-border/70 bg-background'
              )}
            >
              <span
                className={cn(
                  'flex size-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-110',
                  p.featured ? 'bg-ovii-gold text-ovii-indigo' : 'bg-white text-ovii-indigo shadow-card'
                )}
              >
                <p.icon className="size-5" />
              </span>
              <h3 className={cn('mt-5 text-lg font-semibold', p.featured ? 'text-white' : 'text-ovii-indigo')}>{p.title}</h3>
              <p className={cn('mt-2 leading-relaxed', p.featured ? 'text-white/75' : 'text-muted-foreground')}>{p.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function HowItWorks() {
  return (
    <Section id="how-it-works" tone="muted">
      <SectionHeading eyebrow="Get started" title="Up and running in three steps" />
      <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
        {/* connecting line on desktop */}
        <div aria-hidden className="absolute left-[16.6%] right-[16.6%] top-8 hidden h-px bg-gradient-to-r from-ovii-gold via-ovii-mint to-ovii-gold md:block" />
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.08} className="relative">
            <li className="flex flex-col items-center text-center">
              <span className="relative flex size-16 items-center justify-center rounded-2xl bg-ovii-indigo text-ovii-gold shadow-card-hover">
                <s.icon className="size-7" />
                <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-ovii-gold text-xs font-bold text-ovii-indigo">{i + 1}</span>
              </span>
              <h3 className="mt-5 text-lg font-semibold text-ovii-indigo">{s.title}</h3>
              <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          </Reveal>
        ))}
      </ol>
      <Reveal className="mt-12 text-center">
        <Button asChild variant="default" size="lg">
          <Link href="/register">Create your account <ArrowRight /></Link>
        </Button>
      </Reveal>
    </Section>
  );
}

function Security() {
  return (
    <Section id="security" tone="dark" className="overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[32rem] rounded-full bg-ovii-mint/10 blur-3xl" />
      <div className="relative grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-start">
        <div>
          <SectionHeading
            align="left"
            tone="dark"
            eyebrow="Security"
            title="Protection built into every payment"
            lead="Security isn’t a setting you turn on. It’s how every part of Ovii works, from sign-up to the last cent."
          />
          <Reveal delay={0.1} className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <p className="flex items-center gap-2 font-semibold text-white"><ShieldCheck className="size-5 text-ovii-gold" /> Ovii will never</p>
            <ul className="mt-4 space-y-3">
              {NEVER.map((n) => (
                <li key={n} className="flex gap-3 text-sm text-white/75">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ovii-coral/20 text-ovii-coral">✕</span>
                  {n}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {SECURITY.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.06}>
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:bg-white/[0.07]">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-ovii-mint/15 text-ovii-mint"><s.icon className="size-5" /></span>
                <h3 className="mt-4 font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}

function Limits() {
  return (
    <Section id="limits" tone="white">
      <SectionHeading
        eyebrow="Transparent limits"
        title="Verify more, send more"
        lead="Your limit grows as you verify your identity. No surprises — here is exactly how it works."
      />
      <Reveal className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-3xl border border-border/70 shadow-card">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Daily send limits by verification level</caption>
          <thead className="bg-ovii-indigo text-white">
            <tr>
              <th scope="col" className="px-5 py-4 font-semibold sm:px-6">Level</th>
              <th scope="col" className="hidden px-5 py-4 font-semibold sm:table-cell sm:px-6">What you need</th>
              <th scope="col" className="px-5 py-4 text-right font-semibold sm:px-6">Send per 24 hours</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {VERIFICATION_LEVELS.map((v) => (
              <tr key={v.level} className="transition-colors hover:bg-secondary/50">
                <td className="px-5 py-5 sm:px-6">
                  <span className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ovii-gold/20 text-xs font-bold text-ovii-indigo">{v.level}</span>
                    <span>
                      <span className="block font-semibold text-ovii-indigo">{v.name}</span>
                      <span className="block text-xs text-muted-foreground sm:hidden">{v.requirement}</span>
                    </span>
                  </span>
                </td>
                <td className="hidden px-5 py-5 text-muted-foreground sm:table-cell sm:px-6">{v.requirement}</td>
                <td className="px-5 py-5 text-right text-base font-bold tabular-nums text-ovii-indigo sm:px-6">{formatLimit(DAILY_SEND_LIMITS[v.level])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Reveal>
      <Reveal className="mx-auto mt-6 flex max-w-4xl items-start gap-3 rounded-2xl bg-secondary/70 p-4 text-sm text-muted-foreground">
        <BadgeCheck className="mt-0.5 size-5 shrink-0 text-ovii-mint-dark" />
        Receiving money is never blocked by your level. Identity documents are reviewed by our team, usually within 24 hours.
      </Reveal>
    </Section>
  );
}

function Business() {
  const cards = [
    {
      icon: Store, eyebrow: 'Merchants', title: 'Get paid in store and online',
      points: ['Customers pay by your Ovii number', 'Send payment requests they approve with a PIN', 'API with signed webhooks for your website'],
      href: '/become-a-merchant', cta: 'Accept payments',
    },
    {
      icon: Briefcase, eyebrow: 'Agents', title: 'Earn by serving your community',
      points: ['Help customers cash in and cash out', 'Earn commission on every transaction', 'Run it alongside your existing shop'],
      href: '/become-an-agent', cta: 'Become an agent',
    },
  ];
  return (
    <Section id="business" tone="muted">
      <SectionHeading eyebrow="Business" title="Grow with Ovii" lead="Whether you sell or serve, Ovii gives your business a faster way to handle money." />
      <div className="mt-14 grid gap-6 lg:grid-cols-2">
        {cards.map((c, i) => (
          <Reveal key={c.title} delay={i * 0.08}>
            <div className="group flex h-full flex-col rounded-3xl border border-border/70 bg-white p-7 shadow-card transition-shadow hover:shadow-card-hover sm:p-9">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-ovii-indigo text-ovii-gold"><c.icon className="size-6" /></span>
              <p className="mt-6 text-sm font-semibold uppercase tracking-[0.14em] text-ovii-mint-dark">{c.eyebrow}</p>
              <h3 className="mt-2 text-2xl font-bold text-ovii-indigo">{c.title}</h3>
              <ul className="mt-5 flex-1 space-y-3">
                {c.points.map((p) => (
                  <li key={p} className="flex gap-3 text-muted-foreground"><Check className="mt-0.5 size-5 shrink-0 text-success" /> {p}</li>
                ))}
              </ul>
              <Link href={c.href} className="mt-8 inline-flex items-center gap-2 font-semibold text-ovii-indigo">
                {c.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

function Story() {
  return (
    <Section id="story" tone="white">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Why we built Ovii"
            title="Built for the streets, the markets and the future"
            lead="We didn’t build Ovii for the boardroom. People don’t need more banks — they need money that flows."
          />
          <ul className="mt-8 space-y-3">
            {VOICE.map((v, i) => (
              <Reveal key={v} delay={i * 0.05}>
                <li className="flex gap-3 text-foreground"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-ovii-gold" /> {v}</li>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal delay={0.1}>
          <figure className="bg-ovii-card-gradient relative overflow-hidden rounded-3xl p-8 text-white shadow-card-hover sm:p-10">
            <span aria-hidden className="absolute -top-6 right-6 font-serif text-[10rem] leading-none text-white/10">”</span>
            <blockquote className="relative text-xl leading-relaxed sm:text-2xl">
              I didn’t build Ovii to impress the world. I built it because the system wasn’t built for us. Ovii is our way out — a tool, a gateway, a rebellion in code. Because power belongs in your hands.
            </blockquote>
            <figcaption className="relative mt-8 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-ovii-gold font-bold text-ovii-indigo">W</span>
              <span>
                <span className="block font-semibold">Wenkosi</span>
                <span className="block text-sm text-white/60">Founder, Ovii</span>
              </span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </Section>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section id="faq" tone="muted">
      <SectionHeading eyebrow="Help" title="Frequently asked questions" />
      <Reveal className="mx-auto mt-12 max-w-3xl divide-y divide-border overflow-hidden rounded-3xl border border-border/70 bg-white shadow-card">
        {FAQ.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q}>
              <h3>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-${i}`}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold text-ovii-indigo transition-colors hover:bg-secondary/40"
                >
                  {f.q}
                  <ChevronDown className={cn('size-5 shrink-0 text-muted-foreground transition-transform duration-300', isOpen && 'rotate-180')} />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`faq-${i}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <p className="px-6 pb-6 leading-relaxed text-muted-foreground">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </Reveal>
    </Section>
  );
}

/** Closing call to action; sits on the muted background and leads into the dark footer. */
function FinalCta() {
  return (
    <div className="bg-background px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal className="bg-ovii-hero relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white shadow-card-hover sm:px-12 sm:py-20">
        <div aria-hidden className="bg-grid-faint pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <h2 className="relative mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">Your money, ready when you are.</h2>
        <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/75">Open a free Ovii account in about two minutes. All you need is your phone.</p>
        <div className="relative mt-9 flex flex-wrap justify-center gap-3">
          <Button asChild variant="gold" size="xl"><Link href="/register"><UserPlus /> Open a free account</Link></Button>
          <Button asChild variant="glass" size="xl"><Link href="/login">Log in</Link></Button>
        </div>
      </Reveal>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background">
      <PublicHeader />
      <main id="main">
        <Hero />
        <TrustBar />
        <Products />
        <HowItWorks />
        <Security />
        <Limits />
        <Business />
        <Story />
        <Faq />
        <FinalCta />
      </main>
      <PublicFooter />
    </div>
  );
}
