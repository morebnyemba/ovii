import { cn } from '@/lib/utils';

/** Ovii wordmark with a small motion mark. */
export function Logo({ className, tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-bold tracking-tight', className)}>
      <span className="relative flex size-8 items-center justify-center rounded-xl bg-ovii-gold text-ovii-indigo shadow-glow-gold">
        <span className="text-base font-black leading-none">O</span>
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-ovii-mint ring-2 ring-ovii-indigo" />
      </span>
      <span className={cn('text-xl', tone === 'light' ? 'text-white' : 'text-ovii-indigo')}>Ovii</span>
    </span>
  );
}
