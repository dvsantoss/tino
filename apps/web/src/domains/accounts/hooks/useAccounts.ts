import { useQuery } from '@tanstack/react-query';

import { listAccounts } from '@/domains/accounts/services/accounts';

export const ACCOUNTS_QUERY_KEY = ['accounts'] as const;

export function useAccounts() {
  return useQuery({ queryKey: ACCOUNTS_QUERY_KEY, queryFn: listAccounts });
}
