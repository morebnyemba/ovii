import Decimal from 'decimal.js';

/**
 * Formats a monetary amount for display. Accepts the string amounts the API
 * returns and never goes through binary floating point, so cents stay exact.
 */
export function formatMoney(
  amount: string | number | null | undefined,
  currency = 'USD',
  opts: { signed?: boolean; hideCurrency?: boolean } = {}
): string {
  let value: Decimal;
  try {
    value = new Decimal(amount ?? 0);
  } catch {
    value = new Decimal(0);
  }
  const negative = value.isNegative();
  const [whole, cents] = value.abs().toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = negative ? '-' : opts.signed && !value.isZero() ? '+' : '';
  const body = `${grouped}.${cents}`;
  return opts.hideCurrency ? `${sign}${body}` : `${sign}${currency} ${body}`;
}

/** "Just now", "5m ago", "3h ago", "2d ago" or a short date. */
export function formatRelativeTime(dateString: string, now: Date = new Date()): string {
  const date = new Date(dateString);
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (Number.isNaN(diff)) return '';
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Time-of-day greeting for dashboard headers. */
export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
