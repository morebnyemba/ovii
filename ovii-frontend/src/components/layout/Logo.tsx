import { cn } from '@/lib/utils';

/**
 * The OVII wordmark, as on the website (`.logo` in ovii.css). `tone` is kept for
 * existing callers; the app is dark only, so both tones render ivory.
 */
export function Logo({ className }: { className?: string; tone?: 'light' | 'dark' }) {
  return (
    <span className={cn('inline-flex items-center text-[22px] font-black leading-none tracking-[4px] text-foreground', className)}>
      OVII
    </span>
  );
}
