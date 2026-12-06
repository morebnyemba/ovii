import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { absolute: 'Apply to be an Ovii agent' },
  alternates: { canonical: 'https://oviira.com/become-an-agent/apply' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
