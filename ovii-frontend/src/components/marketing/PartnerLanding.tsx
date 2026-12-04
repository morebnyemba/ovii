'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/button';

export interface PartnerLandingProps {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  features: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }[];
  steps: string[];
  checklist: string[];
}

/** Shared marketing layout for the "become a merchant / agent" pages. */
export function PartnerLanding({ eyebrow, title, subtitle, ctaLabel, ctaHref, features, steps, checklist }: PartnerLandingProps) {
  return (
    <div className="min-h-dvh bg-background">
      <section className="bg-ovii-hero relative overflow-hidden text-white">
        <div className="bg-grid-faint pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
          <Link href="/" aria-label="Ovii home"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="glass" size="sm"><Link href="/login">Log in</Link></Button>
          </div>
        </header>
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-20">
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold uppercase tracking-wider text-ovii-mint">
            {eyebrow}
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
            {title}
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 max-w-2xl text-lg text-white/75">
            {subtitle}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="gold" size="xl"><Link href={ctaHref}>{ctaLabel} <ArrowRight /></Link></Button>
            <Button asChild variant="glass" size="xl"><Link href="/register">Create an Ovii account</Link></Button>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto -mt-10 grid max-w-6xl gap-4 px-4 sm:px-6 md:grid-cols-3">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="relative rounded-3xl border border-border/70 bg-card p-6 shadow-card"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-ovii-gold/20 text-ovii-indigo"><f.icon className="size-6" /></span>
            <h3 className="mt-4 text-lg font-semibold text-ovii-indigo">{f.title}</h3>
            <p className="mt-1 text-muted-foreground">{f.body}</p>
          </motion.div>
        ))}
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-ovii-indigo">How it works</h2>
          <ol className="mt-6 space-y-5">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ovii-indigo text-sm font-bold text-white">{i + 1}</span>
                <span className="pt-1.5 text-foreground">{s}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-card sm:p-8">
          <h3 className="font-semibold text-ovii-indigo">What you’ll need</h3>
          <ul className="mt-4 space-y-3">
            {checklist.map((c) => (
              <li key={c} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-success" /> <span>{c}</span></li>
            ))}
          </ul>
          <Button asChild variant="gold" size="lg" block className="mt-8"><Link href={ctaHref}>{ctaLabel}</Link></Button>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} Ovii</footer>
    </div>
  );
}
