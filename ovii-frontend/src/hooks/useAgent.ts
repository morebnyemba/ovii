'use client';

import axios from 'axios';
import useSWR from 'swr';
import api from '@/lib/api';
import { useUserStore } from '@/lib/store/useUserStore';

export interface AgentProfileData {
  agent_code: string;
  business_name: string;
  location: string;
  tier: string | null;
  commission_rate: string | number | null;
  commission_today?: string;
  commission_total?: string;
  is_approved: boolean;
  created_at: string;
}

export type AgentStatus = 'loading' | 'none' | 'pending' | 'approved' | 'error';

const fetcher = (url: string) => api.get<AgentProfileData>(url).then((r) => r.data);

/** The signed-in user's agent profile. 403 for an AGENT-role user = awaiting approval. */
export function useAgent() {
  const { user, isAuthenticated } = useUserStore();
  const isAgentRole = user?.role === 'AGENT';
  const { data, error, isLoading, mutate } = useSWR(isAuthenticated && isAgentRole ? '/agents/profile/' : null, fetcher, {
    shouldRetryOnError: false,
  });

  let status: AgentStatus;
  if (!user) status = 'loading';
  else if (!isAgentRole) status = 'none';
  else if (isLoading) status = 'loading';
  else if (data) status = 'approved';
  else if (axios.isAxiosError(error) && error.response?.status === 403) status = 'pending';
  else if (error) status = 'error';
  else status = 'loading';

  return { profile: data ?? null, status, error, refresh: mutate };
}
