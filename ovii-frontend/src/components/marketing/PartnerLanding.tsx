'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';
import { Reveal, Section, SectionHeading } from './Section';

export interface PartnerLandingProps {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  features: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }[];
  steps: string[];
  checklist: string[];
  /** Optional extra section rendered after "How it works". */
  children?: React.ReactNode;
}

/** Shared layout for the "become a merchant / agent" pages, built on the landing page system. */
export function PartnerLanding({ eyebrow, title, subtitle, ctaLabel, ctaHref, features, steps, checklist, children }: PartnerLandingProps) {
  return (
    <div className="min-h-dvh bg-background">
      <PublicHeader />
      <main id="main">
        <section className="bg-ovii-hero relative overflow-hidden text-white">
          <div className="bg-grid-faint pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" />
          {/* pt clears the fixed header; pb leaves room for the overlapping feature cards */}
          <div className="relative mx-auto max-w-6xl px-4 pb-36 pt-32 sm:px-6 sm:pt-40">
            <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold uppercase tracking-[0.14em] text-ovii-mint">
              {eyebrow}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-3 max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              {title}
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75">
              {subtitle}
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-9 grid gap-3 sm:flex sm:flex-wrap">
              <Button asChild variant="gold" size="xl"><Link href={ctaHref}>{ctaLabel} <ArrowRight /></Link></Button>
              <Button asChild variant="glass" size="xl"><Link href="/register">Create an Ovii account</Link></Button>
            </motion.div>
          </div>
        </section>

        {/* Feature cards overlap the hero, tying the two together */}
        <div className="flow-root bg-background px-4 sm:px-6">
          <div className="relative z-10 mx-auto -mt-24 grid max-w-6xl gap-4 md:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={i * 0.08}>
                <div className="h-full rounded-3xl border border-border/70 bg-white p-6 shadow-card-hover sm:p-7">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-ovii-indigo text-ovii-gold"><f.icon className="size-6" /></span>
                  <h3 className="mt-5 text-lg font-semibold text-ovii-indigo">{f.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Section id="how-it-works" tone="muted">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
            <div>
              <SectionHeading align="left" eyebrow="How it works" title="Get started in three steps" />
              <ol className="mt-8 space-y-6">
                {steps.map((s, i) => (
                  <Reveal key={s} delay={i * 0.06}>
                    <li className="flex gap-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-ovii-indigo text-sm font-bold text-ovii-gold">{i + 1}</span>
                      <span className="pt-2 text-foreground">{s}</span>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>
            <Reveal delay={0.1}>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-card sm:p-8">
                <h3 className="font-semibold text-ovii-indigo">What you’ll need</h3>
                <ul className="mt-5 space-y-3">
                  {checklist.map((c) => (
                    <li key={c} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-success" /> <span>{c}</span></li>
                  ))}
                </ul>
                <Button asChild variant="gold" size="lg" block className="mt-8"><Link href={ctaHref}>{ctaLabel}</Link></Button>
              </div>
            </Reveal>
          </div>
        </Section>

        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
