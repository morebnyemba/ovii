import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';

const COLUMNS = [
  {
    title: 'Personal',
    links: [
      { name: 'Open an account', href: '/register' },
      { name: 'Log in', href: '/login' },
      { name: 'Limits & verification', href: '/#limits' },
      { name: 'Security', href: '/#security' },
    ],
  },
  {
    title: 'Business',
    links: [
      { name: 'Accept payments', href: '/become-a-merchant' },
      { name: 'Become an agent', href: '/become-an-agent' },
      { name: 'Developers', href: '/become-a-merchant#how-it-works' },
    ],
  },
  {
    title: 'Help',
    links: [
      { name: 'Frequently asked questions', href: '/#faq' },
      { name: 'How Ovii works', href: '/#how-it-works' },
      { name: 'Why we built Ovii', href: '/#story' },
    ],
  },
];

/** Footer shared by every public page. */
export function PublicFooter() {
  return (
    <footer className="bg-ovii-indigo-dark text-white/70">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed">
              A mobile-first wallet to send, receive and pay instantly — for everyday people, creators and businesses in Zimbabwe.
            </p>
            <ul className="mt-6 space-y-2 text-xs">
              <li className="flex items-center gap-2"><Lock className="size-3.5 text-ovii-mint" /> Encrypted connections (HTTPS)</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-ovii-mint" /> Every payment confirmed with your PIN</li>
            </ul>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-sm font-semibold text-white">{col.title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.name}>
                    <Link href={l.href} className="transition-colors hover:text-white">{l.name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Ovii. All rights reserved.</p>
          <p className="text-white/50">Ovii will never ask for your PIN or one-time code by phone, SMS or WhatsApp.</p>
        </div>
      </div>
    </footer>
  );
}
