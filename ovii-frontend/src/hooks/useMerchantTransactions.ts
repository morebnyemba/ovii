'use client';

import { usePagedTransactions } from './usePagedTransactions';

/** A page of the approved merchant's transactions (newest first). */
export function useMerchantTransactions(page = 1, enabled = true) {
  return usePagedTransactions('/merchants/transactions/', page, enabled);
}
