import { useQuery } from '@tanstack/react-query';

import { ACCOUNTS_QUERY_KEY } from '@/domains/accounts/hooks/useAccounts';
import { getNetWorthHistory } from '@/domains/accounts/services/accounts';

// Sob o prefixo de contas: toda mutation de conta já invalida a série
export const NET_WORTH_HISTORY_QUERY_KEY = [...ACCOUNTS_QUERY_KEY, 'net-worth-history'] as const;

export function useNetWorthHistory() {
  return useQuery({ queryKey: NET_WORTH_HISTORY_QUERY_KEY, queryFn: getNetWorthHistory });
}
