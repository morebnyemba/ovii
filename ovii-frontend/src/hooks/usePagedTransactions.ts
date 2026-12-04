'use client';

import useSWR from 'swr';
import api from '@/lib/api';
import type { Transaction } from '@/lib/store/useUserStore';

export interface TransactionPage {
  count: number;
  total_pages: number;
  results: Transaction[];
}

const fetcher = (url: string) =>
  api.get(url).then((r) => {
    const d = r.data;
    if (Array.isArray(d)) return { count: d.length, total_pages: 1, results: d } as TransactionPage;
    return { count: d?.count ?? 0, total_pages: d?.total_pages ?? 1, results: d?.results ?? [] } as TransactionPage;
  });

/** One page of a paginated transaction list endpoint, refreshed in the background. */
export function usePagedTransactions(endpoint: string, page = 1, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? `${endpoint}?page=${page}` : null, fetcher, {
    refreshInterval: 20_000,
    keepPreviousData: true,
  });
  return { page: data, error, isLoading, refresh: mutate };
}
