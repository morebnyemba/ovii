'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/layout/Logo';

const STEPS = [
  { icon: CheckCircle2, title: 'Application received', body: 'Your business details and documents are in.', done: true },
  { icon: ShieldCheck, title: 'Verification', body: 'Our team checks your documents and location. Usually 1–3 business days.', done: false },
  { icon: Mail, title: 'You’re live', body: 'We’ll notify you, and your agent code will appear in the app.', done: false },
];

export default function AgentPendingApprovalPage() {
  return (
    <main className="bg-ovii-hero flex min-h-dvh items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md rounded-3xl bg-card p-7 shadow-2xl sm:p-9">
        <Logo tone="dark" />
        <div className="mt-6 flex size-14 items-center justify-center rounded-2xl bg-ovii-gold/20 text-ovii-indigo">
          <motion.span animate={{ rotate: [0, 12, -12, 0] }} transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1 }}>
            <Clock className="size-7" />
          </motion.span>
        </div>
        <h1 className="mt-4 text-2xl font-bold text-ovii-indigo">Application submitted</h1>
        <p className="mt-1 text-muted-foreground">Thanks for applying to become an Ovii agent.</p>
        <ol className="mt-6 space-y-4">
          {STEPS.map((s) => (
            <li key={s.title} className="flex gap-3">
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${s.done ? 'bg-success/12 text-success' : 'bg-secondary text-muted-foreground'}`}>
                <s.icon className="size-[18px]" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{s.title}</span>
                <span className="block text-sm text-muted-foreground">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
        <Button asChild variant="gold" size="lg" block className="mt-8"><Link href="/dashboard">Back to my wallet</Link></Button>
      </motion.div>
    </main>
  );
}
