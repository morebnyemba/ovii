'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
import { X } from 'lucide-react';
import { useUserStore } from '@/lib/store/useUserStore';
import { WebSocketProvider } from '@/components/providers/WebSocketProvider';
import { Sidebar } from '@/components/layout/Sidebar';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { Logo } from '@/components/layout/Logo';
import { getPageTitle } from '@/components/layout/nav-config';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const { logout, user, wallet, isAuthenticated, _hasHydrated, fetchWallet } = useUserStore();

  // Every screen shows balances, so make sure the wallet is loaded once per session.
  useEffect(() => {
    if (_hasHydrated && isAuthenticated && !wallet) fetchWallet();
  }, [_hasHydrated, isAuthenticated, wallet, fetchWallet]);

  // Close the drawer with Escape and lock background scroll while it is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    setDrawerOpen(false);
    logout();
    try {
      await fetch('/api/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
    }
  };

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <WebSocketProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          className: '!rounded-2xl !shadow-card-hover !text-sm !font-medium',
          style: { color: '#f3eee3', background: '#131312', border: '1px solid rgb(243 238 227 / 0.13)', padding: '12px 16px' },
          success: { duration: 5000, iconTheme: { primary: '#d9a441', secondary: '#0a0a0a' } },
          error: { iconTheme: { primary: '#e8a29a', secondary: '#0a0a0a' } },
        }}
      />

      <div className="min-h-dvh bg-background">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 md:block">
          <Sidebar user={user} onLogout={handleLogout} layoutScope="desktop" />
        </aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {drawerOpen && (
            <>
              <motion.div
                key="backdrop"
                className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeDrawer}
              />
              <motion.aside
                key="drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Navigation"
                className="fixed inset-y-0 left-0 z-50 w-[82%] max-w-xs shadow-2xl md:hidden"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 38 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0.4, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -80 || info.velocity.x < -400) closeDrawer();
                }}
              >
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close navigation"
                  className="absolute right-3 top-3.5 z-10 rounded-lg p-2 text-foreground/70 hover:bg-foreground/10"
                >
                  <X className="size-5" />
                </button>
                <Sidebar user={user} onNavigate={closeDrawer} onLogout={handleLogout} layoutScope="mobile" />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="flex min-h-dvh flex-col md:pl-72">
          {/* Top bar */}
          <header className="glass sticky top-0 z-20 border-b border-border/70">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="md:hidden">
                <Logo tone="dark" />
              </div>
              <motion.h2
                key={pathname}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="hidden text-lg font-semibold text-foreground md:block"
              >
                {getPageTitle(pathname, user)}
              </motion.h2>
              <div className="flex items-center gap-1">
                <NotificationBell />
              </div>
            </div>
          </header>

          <main id="main" className="flex-1 pb-28 md:pb-12">
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
          </main>
        </div>

        <MobileTabBar onMore={() => setDrawerOpen(true)} />
      </div>
    </WebSocketProvider>
  );
}
