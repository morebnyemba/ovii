/**
 * Rolling 24-hour send limits per verification level, in USD.
 * Must mirror TRANSACTION_LIMITS in ovii_backend/settings.py.
 */
export const DAILY_SEND_LIMITS = [0, 100, 1000, 10000] as const;

export const VERIFICATION_LEVELS = [
  { level: 1, name: 'Phone verified', requirement: 'Sign up with your phone number and a one-time code' },
  { level: 2, name: 'Identity verified', requirement: 'Upload a photo of your national ID' },
  { level: 3, name: 'Address verified', requirement: 'Upload a recent utility bill or bank statement' },
] as const;

export function formatLimit(usd: number): string {
  return `$${usd.toLocaleString('en-US')}`;
}
