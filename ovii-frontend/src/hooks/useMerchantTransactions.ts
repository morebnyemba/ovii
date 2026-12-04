'use client';

import useSWR from 'swr';
import api from '@/lib/api';
import type { Transaction } from '@/lib/store/useUserStore';

interface Page {
  count: number;
  total_pages: number;
  results: Transaction[];
}

const fetcher = (url: string) =>
  api.get(url).then((r) => {
    const d = r.data;
    if (Array.isArray(d)) return { count: d.length, total_pages: 1, results: d } as Page;
    return { count: d?.count ?? 0, total_pages: d?.total_pages ?? 1, results: d?.results ?? [] } as Page;
  });

/** A page of the approved merchant's transactions (newest first). */
export function useMerchantTransactions(page = 1, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? `/merchants/transactions/?page=${page}` : null, fetcher, {
    refreshInterval: 20_000,
    keepPreviousData: true,
  });
  return { page: data, error, isLoading, refresh: mutate };
}
