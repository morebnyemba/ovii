# Ovii website (oviira.com): how it is wired

The marketing site is the designer's static HTML, served by the Next.js app.
Nothing here is built or bundled: edit the files and redeploy.

| What | Where | Served at |
|---|---|---|
| Marketing pages | `public/site/<name>.html` | `/<name>` (`index.html` → `/`) |
| Stylesheet and scripts | `public/assets/` (`ovii.css`, `ovii.js`, `academy.js`, `contact.js`) | `/assets/...` |
| og:image | `public/og-image.png` (source: `site-src/og-image.html`) | `/og-image.png` |
| Legal pages (unpublished) | `site-src/legal-drafts/` | not served |
| Account screens (React, same CSS) | `src/app/(site)/` | `/login`, `/register`, `/merchants/onboarding`, `/become-an-agent/apply` |
| 404 | `src/app/global-not-found.tsx` | any unknown URL |

## Editing

- **Copy or layout of a marketing page:** edit its HTML in `public/site/`.
  Links are clean and root-absolute (`/personal`, `/assets/ovii.css`), so
  preview with `npm run dev` and open http://localhost:3000, not by
  double-clicking the file.
- **Look and feel:** `public/assets/ovii.css`. It is shared by the static pages
  and the React account screens, so one edit changes both. The block at the
  end marked "app states" holds the form error and busy styles the app needs.
- **Header, nav or footer:** they are copied into every HTML file *and* into
  `src/components/site/SiteChrome.tsx`. Change all of them together.
- **A new page:** drop `new-page.html` into `public/site/`. The route `/new-page`
  appears on the next build (`next.config.ts` reads the folder). Also add it
  to `publicPaths` in `src/proxy.ts`, or logged-out visitors are sent to /login,
  and to `public/sitemap.xml`.

## Publishing the legal pages

Only after every brass `[bracket]` is filled and counsel has approved them:

1. Move the files from `site-src/legal-drafts/` to `public/site/`.
2. Add their URLs back to `public/sitemap.xml`.

Their routes are already public in `src/proxy.ts`; until then they answer 404.

## Why the account screens are a separate root layout

`ovii.css` styles bare elements (`header`, `nav`, `section`, `h1`). The
dashboard still uses the old Tailwind theme, so the two must never load on the
same page. `src/app/(site)` and `src/app/(app)` are separate root layouts:
moving between them is always a full page load, so the stylesheets cannot mix.

## Contact form

`public/site/contact.html` posts to `/api/contact`, which `next.config.ts`
proxies to the API at `POST /api/notifications/contact/`. The API stores the
message (Django admin → Contact messages), then emails it to `SUPPORT_EMAIL`
with Reply-To set to the sender. It is limited to 5 messages per hour per
client, and has a honeypot field. If the email fails, the message stays in the
admin, where the "Email to support (again)" action resends it.
