'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Bell, Eye, Fingerprint, Lock } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';

const POINTS = [
  { icon: Fingerprint, text: 'Every payment confirmed with your PIN' },
  { icon: Eye, text: 'Fees shown before you confirm' },
  { icon: Bell, text: 'Instant alerts for every transaction' },
  { icon: Lock, text: 'Encrypted connections (HTTPS)' },
];

/**
 * Layout for login / register: brand panel on large screens, a simple
 * header on small ones, and the form centred on a calm background.
 */
export function AuthShell({ mode, children }: { mode: 'login' | 'register'; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel (desktop) */}
      <aside className="bg-ovii-hero relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="bg-grid-faint pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
        <Link href="/" aria-label="Ovii home" className="relative w-fit"><Logo /></Link>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            {mode === 'login' ? <>Welcome back.<br />Your money is waiting.</> : <>Open your account<br />in about two minutes.</>}
          </h2>
          <ul className="mt-10 space-y-4">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-white/80">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-ovii-gold"><p.icon className="size-[18px]" /></span>
                {p.text}
              </li>
            ))}
          </ul>
        </motion.div>
        <p className="relative text-xs text-white/50">Ovii will never ask for your PIN or one-time code by phone, SMS or WhatsApp.</p>
      </aside>

      {/* Form side */}
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-[4.5rem] items-center justify-between px-4 sm:px-8">
          <Link href="/" aria-label="Ovii home" className="lg:hidden"><Logo tone="dark" /></Link>
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
        </header>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <p className="px-4 pb-6 text-center text-sm text-muted-foreground sm:px-8">
          {mode === 'login' ? (
            <>New to Ovii? <Link href="/register" className="font-semibold text-ovii-indigo hover:underline">Open a free account</Link></>
          ) : (
            <>Already have an account? <Link href="/login" className="font-semibold text-ovii-indigo hover:underline">Log in</Link></>
          )}
        </p>
      </div>
    </main>
  );
}
