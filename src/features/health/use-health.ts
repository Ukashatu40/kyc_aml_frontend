'use client';

import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api/client';

export const HEALTH_POLL_MS = 15_000;

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: async () => unwrap(await api.GET('/api/v1/health')),
    refetchInterval: (q) =>
      typeof document !== 'undefined' && document.hidden
        ? false
        : q.state.error
          ? 30_000
          : HEALTH_POLL_MS,
  });
}
