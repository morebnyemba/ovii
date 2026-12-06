'use client';

import { usePathname } from 'next/navigation';

/**
 * Header and footer for the React account screens, identical to the markup in
 * public/site/*.html. When the nav or footer changes there, change it here too.
 *
 * Plain <a> on purpose: most targets are static pages or the other root layout,
 * which need a full page load anyway.
 */

const NAV = [
  ['/personal', 'Personal'],
  ['/become-a-merchant', 'Business'],
  ['/become-an-agent', 'Agents'],
  ['/developers', 'Developers'],
  ['/learn', 'Learn'],
  ['/security', 'Security'],
  ['/login', 'Log in'],
] as const;

export function SiteHeader() {
  const path = usePathname();
  const cur = (href: string) => (href === path ? ('page' as const) : undefined);
  return (
    <header>
      <div className="w">
        <nav>
          <a className="logo" href="/">OVII</a>
          <div className="links">
            {NAV.map(([href, label]) => <a key={href} href={href} aria-current={cur(href)}>{label}</a>)}
            <a className="btn s" href="/register">Open account</a>
          </div>
          <details className="mnav">
            <summary>Menu</summary>
            <div>
              {NAV.map(([href, label]) => <a key={href} href={href} aria-current={cur(href)}>{label}</a>)}
              <a href="/register" style={{ color: 'var(--acc)', fontWeight: 700 }}>Open account →</a>
            </div>
          </details>
        </nav>
      </div>
    </header>
  );
}

const FOOTER: [string, [string, string][]][] = [
  ['Product', [['/personal', 'Wallet'], ['/personal', 'Send & Receive'], ['/become-a-merchant', 'Accept payments'], ['/security', 'Security']]],
  ['Get Started', [['/register', 'Open account'], ['/login', 'Log in'], ['/become-a-merchant', 'Become a Merchant'], ['/become-an-agent', 'Become an Agent']]],
  ['Learn', [['/learn', 'Ovii Academy'], ['/movement', 'The Ovii Code'], ['/faq', 'FAQ'], ['/contact', 'Contact']]],
  ['Build With Us', [['/developers', 'Developers'], ['/contact?topic=partnerships', 'Partnerships'], ['/about', 'About Ovii']]],
  ['Legal', [['/terms', 'Terms of Service'], ['/privacy', 'Privacy Policy'], ['/cookies', 'Cookies'], ['/acceptable-use', 'Acceptable Use'], ['/merchant-terms', 'Merchant Terms'], ['/agent-terms', 'Agent Terms'], ['/aml-kyc', 'AML & KYC'], ['/complaints', 'Complaints']]],
];

export function SiteFooter() {
  return (
    <footer>
      <div className="w">
        <div className="fg">
          <div>
            <div className="logo" style={{ color: 'var(--fg)' }}>OVII</div>
            <p>A mobile-first wallet for people and businesses in Zimbabwe.</p>
          </div>
          {FOOTER.map(([title, links]) => (
            <div key={title}>
              <h4>{title}</h4>
              {links.map(([href, label]) => <a key={label} href={href}>{label}</a>)}
            </div>
          ))}
        </div>
        <p className="safe">Ovii will never ask for your PIN or one-time code by phone, SMS or WhatsApp.</p>
        <div className="copy">
          <span>© 2026 Ovii. Powered by Mandauric (Private) Limited. All rights reserved.</span>
          <span>Move different. Move together.</span>
        </div>
      </div>
    </footer>
  );
}

/** The page-title band every account screen opens with (`.pg` in ovii.css). */
export function PageIntro({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent: string; sub: string }) {
  return (
    <div className="pg">
      <div className="w">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title} <span className="serif">{accent}</span></h1>
        <p className="sub">{sub}</p>
      </div>
    </div>
  );
}

/** Narrow centred column under the intro (`.auth` in ovii.css). */
export function AuthColumn({ children }: { children: React.ReactNode }) {
  return (
    <section className="flush">
      <div className="w"><div className="auth">{children}</div></div>
    </section>
  );
}

export function SafetyNote() {
  return <p className="safe">Never share your PIN or one-time code. Ovii will never ask for it.</p>;
}
