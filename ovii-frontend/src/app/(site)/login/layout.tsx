import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Log in to your Ovii account.',
  alternates: { canonical: 'https://oviira.com/login' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
