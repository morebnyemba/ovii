'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MOBILE_TABS, isActivePath } from './nav-config';

/** Thumb-friendly bottom navigation for phones. */
export function MobileTabBar({ onMore }: { onMore: () => void }) {
  const pathname = usePathname() ?? '';

  return (
    <nav
      aria-label="Primary"
      className="glass fixed inset-x-0 bottom-0 z-30 border-t border-border/70 pb-safe md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const active = isActivePath(pathname, tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex flex-col items-center gap-1 pt-2.5 pb-1 text-[11px] font-medium transition-colors',
                  active ? 'text-ovii-indigo' : 'text-muted-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tab-active"
                    className="absolute top-0 h-1 w-8 rounded-b-full bg-ovii-gold"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                  />
                )}
                <tab.icon className={cn('size-5', active && 'stroke-[2.4]')} />
                {tab.name}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onMore}
            className="flex w-full flex-col items-center gap-1 pt-2.5 pb-1 text-[11px] font-medium text-muted-foreground"
          >
            <Menu className="size-5" />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
