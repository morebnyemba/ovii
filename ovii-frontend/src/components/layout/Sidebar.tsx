'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { User } from '@/lib/store/useUserStore';
import { getNavGroups, isActivePath } from './nav-config';
import { Logo } from './Logo';
import { usePaymentRequests } from '@/hooks/usePaymentRequests';

interface SidebarProps {
  user: User | null;
  onNavigate?: () => void;
  onLogout: () => void;
  /** Distinguishes the desktop rail from the mobile drawer so their active pills animate independently. */
  layoutScope: string;
}

function initials(user: User | null) {
  const value = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase();
  return value || 'O';
}

export function Sidebar({ user, onNavigate, onLogout, layoutScope }: SidebarProps) {
  const pathname = usePathname() ?? '';
  const groups = getNavGroups(user);
  const { requests } = usePaymentRequests();
  const badges: Record<string, number> = { '/payments': requests.length };

  return (
    <div className="flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Ovii home">
          <Logo />
        </Link>
      </div>

      {/* Profile chip */}
      <Link
        href="/profile"
        onClick={onNavigate}
        className="mx-3 mb-2 flex items-center gap-3 rounded-2xl bg-foreground/[0.06] p-3 transition-colors hover:bg-foreground/10"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-ovii-mint to-ovii-mint-dark text-sm font-bold text-primary-foreground">
          {initials(user)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-foreground">
            {user ? `${user.first_name} ${user.last_name}`.trim() || 'Your account' : 'Your account'}
          </span>
          <span className="block truncate text-xs text-foreground/55 tabular-nums">{user?.phone_number}</span>
        </span>
      </Link>

      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-2" aria-label="Main">
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-foreground/35">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        active ? 'text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={`nav-active-${layoutScope}`}
                          className="absolute inset-0 rounded-xl border border-ovii-gold/40 bg-ovii-gold/12"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <item.icon
                        className={cn(
                          'relative size-[18px] shrink-0 transition-colors',
                          active ? 'text-ovii-gold' : 'text-muted-foreground group-hover:text-ovii-gold'
                        )}
                      />
                      <span className="relative truncate">{item.name}</span>
                      {badges[item.href] > 0 && (
                        <span
                          className={cn(
                            'relative ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                            'bg-primary text-primary-foreground'
                          )}
                          aria-label={`${badges[item.href]} pending`}
                        >
                          {badges[item.href]}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ovii-coral transition-colors hover:bg-ovii-coral/10"
        >
          <LogOut className="size-[18px]" />
          Log out
        </button>
      </div>
    </div>
  );
}
