import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// Marketing pages are static HTML in public/site (see public/site/README.md).
// Each file is served at a clean route: index.html -> /, personal.html -> /personal.
const SITE_DIR = path.join(process.cwd(), "public", "site");
const sitePages = fs
  .readdirSync(SITE_DIR)
  .filter((f) => f.endsWith(".html"))
  .map((f) => f.slice(0, -".html".length));

const apiOrigin = (process.env.NEXT_PUBLIC_API_URL || "https://api.oviira.com").replace(/\/api\/?$/, "");
const wsOrigin = process.env.NEXT_PUBLIC_WEBSOCKET_URL || "wss://api.oviira.com";

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} ${wsOrigin}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    // Needed because the app has two root layouts: (site) and (app).
    globalNotFound: true,
  },
  async rewrites() {
    return {
      // beforeFiles so "/" resolves to the static home page.
      beforeFiles: sitePages.map((page) => ({
        source: page === "index" ? "/" : `/${page}`,
        destination: `/site/${page}.html`,
      })),
      // The static contact form posts same-origin; this proxies it to the API.
      afterFiles: [{ source: "/api/contact", destination: `${apiOrigin}/api/notifications/contact/` }],
    };
  },
  async headers() {
    return [
      // Static site assets aren't fingerprinted, so cache briefly and revalidate in
      // the background: repeat visits on slow data skip the round trip, and a
      // design change still shows within minutes.
      {
        source: "/assets/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=600, stale-while-revalidate=86400" }],
      },
      {
        source: "/og-image.png",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
