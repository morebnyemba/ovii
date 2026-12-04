'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type Tone = 'white' | 'muted' | 'dark';

const TONES: Record<Tone, string> = {
  white: 'bg-white',
  muted: 'bg-background',
  dark: 'bg-ovii-indigo text-white',
};

/**
 * Consistent vertical rhythm for every landing section: same container
 * width, same padding, an anchor offset that clears the fixed header.
 */
export function Section({
  id, tone = 'white', className, children,
}: { id?: string; tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn('relative scroll-mt-20 py-20 sm:py-28', TONES[tone], className)}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">{children}</div>
    </section>
  );
}

/** Eyebrow + title + lead paragraph, used at the top of each section. */
export function SectionHeading({
  eyebrow, title, lead, align = 'center', tone = 'light',
}: { eyebrow: string; title: React.ReactNode; lead?: React.ReactNode; align?: 'center' | 'left'; tone?: 'light' | 'dark' }) {
  return (
    <Reveal className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <p className={cn('text-sm font-semibold uppercase tracking-[0.14em]', tone === 'dark' ? 'text-ovii-mint' : 'text-ovii-mint-dark')}>{eyebrow}</p>
      <h2 className={cn('mt-3 text-3xl font-bold tracking-tight sm:text-4xl', tone === 'dark' ? 'text-white' : 'text-ovii-indigo')}>{title}</h2>
      {lead && <p className={cn('mt-4 text-lg leading-relaxed', tone === 'dark' ? 'text-white/70' : 'text-muted-foreground')}>{lead}</p>}
    </Reveal>
  );
}

/**
 * Fades content up as it scrolls into view. Content is never left hidden:
 * `amount` is low and the animation runs once.
 */
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
