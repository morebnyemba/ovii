import type { Metadata, Viewport } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { SITE_FAVICON } from '@/lib/site';

/*
 * Root layout for the account screens that share the marketing look
 * (login, register, merchant onboarding, agent apply). It is a separate root
 * layout from (app) on purpose: ovii.css styles bare elements (header, nav,
 * section, h1), so it must never be loaded alongside the dashboard. Navigating
 * between two root layouts is always a full page load, which guarantees that.
 */

export const metadata: Metadata = {
  title: { default: 'Ovii', template: '%s — Ovii' },
  robots: { index: false, follow: false },
  icons: { icon: SITE_FAVICON },
  metadataBase: new URL('https://oviira.com'),
  openGraph: {
    type: 'website',
    siteName: 'Ovii',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'OVII. Move different. Move together.' }],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Same file the static pages use, so it is already cached on arrival. */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/assets/ovii.css" />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        {/* Same script as the static pages: nav state, mobile menu. */}
        <script src="/assets/ovii.js" defer />
      </body>
    </html>
  );
}
