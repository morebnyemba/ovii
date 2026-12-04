'use client';

import useSWR from 'swr';
import api, { unwrapList } from '@/lib/api';
import { useUserStore } from '@/lib/store/useUserStore';

export interface PaymentRequest {
  id: number;
  transaction_reference: string;
  amount: string;
  description: string;
  timestamp: string;
  merchant_name: string | null;
  merchant_phone: string | null;
  status: string;
}

const fetcher = (url: string) => api.get(url).then((r) => unwrapList<PaymentRequest>(r.data));

/** Merchant payment requests waiting for the signed-in customer's approval. */
export function usePaymentRequests() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const { data, error, isLoading, mutate } = useSWR(
    isAuthenticated ? '/wallets/payment-requests/' : null,
    fetcher,
    { refreshInterval: 30_000, revalidateOnFocus: true }
  );
  return { requests: data ?? [], error, isLoading, refresh: mutate };
}
