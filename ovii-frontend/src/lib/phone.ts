/** "+263 771 234 567" while typing; digits only, grouped in threes. */
export function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 15);
  const groups = digits.match(/.{1,3}/g) ?? [];
  return groups.length ? `+${groups.join(' ')}` : '';
}

/** E.164 for the API ("+263771234567"), or null if it can't be a phone number. */
export function toE164(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  return /^\d{10,15}$/.test(digits) ? `+${digits}` : null;
}

export const PHONE_HINT = 'Please enter a valid phone number (e.g., +263712345678).';
