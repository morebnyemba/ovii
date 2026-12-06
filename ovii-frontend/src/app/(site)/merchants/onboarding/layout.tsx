import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Register your business',
  alternates: { canonical: 'https://oviira.com/merchants/onboarding' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
