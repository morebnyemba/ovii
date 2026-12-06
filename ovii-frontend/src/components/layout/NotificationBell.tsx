'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useNotificationStore } from '@/lib/store/useNotificationStore';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Bell button with an animated notifications popover (sheet on mobile). */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex size-10 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-secondary"
      >
        <motion.span
          key={unreadCount}
          animate={unreadCount ? { rotate: [0, -14, 12, -8, 0] } : {}}
          transition={{ duration: 0.6 }}
          className="flex"
        >
          <Bell className="size-5" />
        </motion.span>
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex min-w-[18px] items-center justify-center rounded-full bg-ovii-coral px-1 text-[10px] font-bold leading-[18px] text-foreground ring-2 ring-card">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Notifications"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-x-3 top-[4.25rem] z-50 origin-top-right overflow-hidden rounded-2xl border border-border bg-popover shadow-card-hover sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h3 className="font-semibold text-foreground">Notifications</h3>
                <p className="text-xs text-muted-foreground">
                  {unreadCount ? `${unreadCount} unread` : "You're all caught up"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllAsRead()}
                    className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-success transition-colors hover:bg-success/10"
                  >
                    <CheckCheck className="size-4" /> Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary sm:hidden"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {notifications.length > 0 ? (
              <ul className="scrollbar-thin max-h-[60vh] overflow-y-auto sm:max-h-96">
                {notifications.slice(0, 15).map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => !n.is_read && markAsRead(n.id)}
                      className={cn(
                        'flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors last:border-0 hover:bg-secondary/60',
                        !n.is_read && 'bg-ovii-mint/[0.06]'
                      )}
                    >
                      <span
                        className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.is_read ? 'bg-transparent' : 'bg-ovii-mint')}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground">{n.title}</span>
                        <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{n.message}</span>
                        <span className="mt-1 block text-xs text-muted-foreground/80">{formatRelativeTime(n.created_at)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center px-6 py-10 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-secondary">
                  <Bell className="size-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">No notifications yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Payments and account updates will show up here.</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
