import { useQuery } from '@tanstack/react-query';

import { getSession } from '@/domains/auth/services/auth';

export const SESSION_QUERY_KEY = ['session'] as const;

export function useSession() {
  // Sem retry: 401 é resposta definitiva, não falha de rede
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: getSession,
    staleTime: Infinity,
    retry: false,
  });
}
