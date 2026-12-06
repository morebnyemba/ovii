import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { SITE_FAVICON } from "@/lib/site";
import "../globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ovii",
    template: "%s — Ovii",
  },
  icons: { icon: SITE_FAVICON },
  robots: { index: false, follow: false },
  description: "Ovii — send, receive and pay instantly. A mobile-first wallet for creators, freelancers, vendors and everyday people.",
  applicationName: "Ovii",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased font-sans">
        {/* Scroll-reveal content starts hidden for its entrance animation;
            without JavaScript it must simply be visible. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
