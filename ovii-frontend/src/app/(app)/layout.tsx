import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { MotionProvider } from "@/components/providers/MotionProvider";
import "../globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ovii — Money that moves with you",
    template: "%s · Ovii",
  },
  description: "Ovii — send, receive and pay instantly. A mobile-first wallet for creators, freelancers, vendors and everyday people.",
  applicationName: "Ovii",
};

export const viewport: Viewport = {
  themeColor: "#1A1B4B",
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
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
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
