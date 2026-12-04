import axios from 'axios';

/**
 * Turns an API/axios error into one readable sentence. Handles DRF shapes:
 * {"detail": "..."}, {"field": ["..."]}, {"non_field_errors": ["..."]}.
 */
export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Network error. Check your connection and try again.';
    const data = err.response.data as unknown;
    if (typeof data === 'string' && data.length < 200) return data;
    if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      if (typeof obj.detail === 'string') return obj.detail;
      if (typeof obj.message === 'string') return obj.message;
      for (const value of Object.values(obj)) {
        if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
        if (typeof value === 'string') return value;
      }
    }
    if (err.response.status >= 500) return 'Our servers had a problem. Please try again shortly.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
