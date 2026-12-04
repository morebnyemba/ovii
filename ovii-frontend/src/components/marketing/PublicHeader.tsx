'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const NAV = [
  { name: 'Personal', href: '/#personal' },
  { name: 'Security', href: '/#security' },
  { name: 'Business', href: '/become-a-merchant' },
  { name: 'Agents', href: '/become-an-agent' },
  { name: 'Help', href: '/#faq' },
];

/**
 * Site header for every public page. It sits transparently on top of the
 * dark hero (white text) and becomes a solid, blurred bar once you scroll,
 * so the header and hero always read as one unit.
 */
export function PublicHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The mobile menu only exists below the lg breakpoint: if the window grows
  // past it while the menu is open, close it so the scroll lock is released.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => e.matches && setOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Lock page scroll while the mobile menu is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300',
        solid ? 'border-b border-border/70 bg-white/85 shadow-sm backdrop-blur-xl' : 'border-b border-transparent bg-transparent'
      )}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-ovii-indigo">
        Skip to content
      </a>
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link href="/" aria-label="Ovii home" className="shrink-0">
          <Logo tone={solid ? 'dark' : 'light'} />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                solid ? 'text-foreground/75 hover:bg-secondary hover:text-foreground' : 'text-white/80 hover:bg-white/10 hover:text-white'
              )}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant={solid ? 'ghost' : 'glass'} size="sm" className="hidden sm:inline-flex">
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild variant="gold" size="sm">
            <Link href="/register">Open account</Link>
          </Button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            className={cn('rounded-lg p-2 lg:hidden', solid ? 'text-ovii-indigo hover:bg-secondary' : 'text-white hover:bg-white/10')}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-border/70 bg-white lg:hidden"
          >
            <ul className="mx-auto max-w-6xl space-y-1 px-4 py-4 sm:px-6">
              {NAV.map((item) => (
                <li key={item.name}>
                  <Link href={item.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 font-medium text-foreground hover:bg-secondary">
                    {item.name}
                  </Link>
                </li>
              ))}
              <li className="grid grid-cols-2 gap-2 pt-3">
                <Button asChild variant="outline" size="lg"><Link href="/login">Log in</Link></Button>
                <Button asChild variant="gold" size="lg"><Link href="/register">Open account</Link></Button>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
