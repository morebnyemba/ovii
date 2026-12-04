'use client';

import axios from 'axios';
import useSWR from 'swr';
import api from '@/lib/api';
import { useUserStore, type MerchantProfile } from '@/lib/store/useUserStore';

export type MerchantStatus = 'loading' | 'none' | 'pending' | 'approved' | 'error';

const fetcher = (url: string) => api.get<MerchantProfile>(url).then((r) => r.data);

/**
 * The signed-in user's merchant profile and onboarding state.
 * /merchants/profile/ only answers approved merchants; a 403 for a user whose
 * role is MERCHANT means their application is still under review.
 */
export function useMerchant() {
  const { user, isAuthenticated } = useUserStore();
  const isMerchantRole = user?.role === 'MERCHANT';
  const { data, error, isLoading, mutate } = useSWR(isAuthenticated && isMerchantRole ? '/merchants/profile/' : null, fetcher, {
    shouldRetryOnError: false,
  });

  let status: MerchantStatus;
  if (!user) status = 'loading';
  else if (!isMerchantRole) status = 'none';
  else if (isLoading) status = 'loading';
  else if (data) status = 'approved';
  else if (axios.isAxiosError(error) && error.response?.status === 403) status = 'pending';
  else if (error) status = 'error';
  else status = 'loading';

  return { profile: data ?? null, status, error, refresh: mutate };
}
