import type { Metadata, Viewport } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { SITE_FAVICON } from '@/lib/site';

// The designer's 404.html, as the app-wide 404 (the app has two root layouts,
// so there is no single layout a not-found.tsx could render inside).

export const metadata: Metadata = {
  title: 'Page not found — Ovii',
  description: 'We couldn’t find that page.',
  robots: { index: false, follow: false },
  icons: { icon: SITE_FAVICON },
};

export const viewport: Viewport = { themeColor: '#0a0a0a', colorScheme: 'dark', viewportFit: 'cover' };

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/assets/ovii.css" />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteHeader />
        <main id="main">
          <div className="pg">
            <div className="w">
              <span className="eyebrow">404</span>
              <h1>Wrong <span className="serif">move.</span></h1>
              <p className="sub">We couldn’t find that page.</p>
              <div className="cta"><a className="btn" href="/">Back to home</a></div>
            </div>
          </div>
        </main>
        <SiteFooter />
        {/* Same script as the static pages: nav state, mobile menu. */}
        <script src="/assets/ovii.js" defer />
      </body>
    </html>
  );
}
