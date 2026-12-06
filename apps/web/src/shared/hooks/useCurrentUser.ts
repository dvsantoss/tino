import { useQuery } from '@tanstack/react-query';

import { getCurrentUser } from '@/shared/services/currentUser';

export const CURRENT_USER_QUERY_KEY = ['me'] as const;

export function useCurrentUser() {
  // O usuário não muda durante a visita
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: getCurrentUser,
    staleTime: Infinity,
  });
}
