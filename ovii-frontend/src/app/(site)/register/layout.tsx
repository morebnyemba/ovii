import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Open your Ovii account' },
  description: 'Open an Ovii account in minutes.',
  alternates: { canonical: 'https://oviira.com/register' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
