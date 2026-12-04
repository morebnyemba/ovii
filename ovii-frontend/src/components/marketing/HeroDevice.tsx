'use client';

import { motion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, Bell, CheckCircle2, Lock, Send, Store } from 'lucide-react';

/**
 * Illustrative phone showing the real Ovii interface patterns (balance card,
 * activity, PIN confirmation). Sample data only.
 */
export function HeroDevice() {
  return (
    <div className="relative mx-auto w-full max-w-[22rem]" aria-hidden>
      {/* Glow */}
      <div className="absolute -inset-10 rounded-full bg-ovii-mint/20 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 30, rotate: -2 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-[2.6rem] border border-white/15 bg-ovii-indigo-dark p-3 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)]"
      >
        <div className="overflow-hidden rounded-[2.1rem] bg-background">
          {/* status bar */}
          <div className="flex items-center justify-between px-6 pb-1 pt-3 text-[10px] font-semibold text-ovii-indigo">
            <span>9:41</span>
            <span className="h-5 w-20 rounded-full bg-ovii-indigo-dark" />
            <span>100%</span>
          </div>

          <div className="space-y-3 p-4">
            <div className="bg-ovii-card-gradient rounded-2xl p-4 text-white">
              <p className="text-[11px] text-white/60">Available balance</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">
                <span className="mr-1 text-sm font-semibold text-white/60">USD</span>1,284.50
              </p>
              <div className="mt-3 flex gap-2">
                <span className="flex items-center gap-1 rounded-lg bg-ovii-gold px-2.5 py-1.5 text-[11px] font-semibold text-ovii-indigo">
                  <Send className="size-3" /> Send
                </span>
                <span className="flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold">
                  <Store className="size-3" /> Pay
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-card p-3 shadow-card">
              <p className="mb-1 text-[11px] font-semibold text-ovii-indigo">Recent activity</p>
              {[
                { icon: ArrowDownLeft, title: 'From Tendai', amt: '+USD 120.00', in: true },
                { icon: ArrowUpRight, title: 'Paid Bakers Inn', amt: '−USD 18.50', in: false },
                { icon: ArrowUpRight, title: 'To Chipo', amt: '−USD 40.00', in: false },
              ].map((r) => (
                <div key={r.title} className="flex items-center gap-2 py-1.5">
                  <span className={`flex size-7 items-center justify-center rounded-lg ${r.in ? 'bg-success/10 text-success' : 'bg-ovii-coral/10 text-ovii-coral-dark'}`}>
                    <r.icon className="size-3.5" />
                  </span>
                  <span className="flex-1 text-[11px] font-medium text-foreground">{r.title}</span>
                  <span className={`text-[11px] font-semibold tabular-nums ${r.in ? 'text-success' : 'text-foreground'}`}>{r.amt}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-card p-3 text-center shadow-card">
              <p className="flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground"><Lock className="size-3" /> Confirm with your PIN</p>
              <div className="mt-2 flex justify-center gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <motion.span
                    key={i}
                    className="flex size-8 items-center justify-center rounded-lg border-2 border-ovii-indigo/20"
                    initial={{ borderColor: 'rgba(26,27,75,0.2)' }}
                    animate={{ borderColor: ['rgba(26,27,75,0.2)', 'rgba(255,194,71,1)', 'rgba(26,27,75,0.2)'] }}
                    transition={{ duration: 2.4, repeat: Infinity, delay: 1 + i * 0.25, repeatDelay: 2 }}
                  >
                    <motion.span
                      className="size-2 rounded-full bg-ovii-indigo"
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1, 1, 0] }}
                      transition={{ duration: 4.4, repeat: Infinity, delay: 1 + i * 0.25, times: [0, 0.1, 0.9, 1] }}
                    />
                  </motion.span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Floating notification */}
      <motion.div
        initial={{ opacity: 0, x: 30, y: -10 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 0.9, type: 'spring', stiffness: 200, damping: 20 }}
        className="absolute -right-2 -top-6 flex items-center gap-2 rounded-2xl bg-white p-3 pr-4 shadow-card-hover sm:-right-10"
      >
        <span className="flex size-8 items-center justify-center rounded-xl bg-success/12 text-success"><Bell className="size-4" /></span>
        <span>
          <span className="block text-[11px] font-semibold text-ovii-indigo">Money received</span>
          <span className="block text-[10px] text-muted-foreground">USD 120.00 from Tendai</span>
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.2, type: 'spring', stiffness: 200, damping: 20 }}
        className="absolute -bottom-5 -left-2 flex items-center gap-2 rounded-2xl bg-white p-3 pr-4 shadow-card-hover sm:-left-10"
      >
        <CheckCircle2 className="size-5 text-success" />
        <span className="text-[11px] font-semibold text-ovii-indigo">Payment confirmed</span>
      </motion.div>
    </div>
  );
}
