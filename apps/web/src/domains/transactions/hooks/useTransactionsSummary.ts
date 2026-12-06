import type { Period } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';

import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import { getTransactionsSummary } from '@/domains/transactions/services/transactions';

export function useTransactionsSummary(period: Period) {
  return useQuery({
    queryKey: [...TRANSACTIONS_QUERY_KEY, 'summary', period],
    queryFn: () => getTransactionsSummary(period),
  });
}
