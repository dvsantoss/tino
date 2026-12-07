import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import { getTransactionsSummary } from '@/domains/transactions/services/transactions';
import type { StatementFilters } from '@/domains/transactions/utils/statement-filters';

export function useTransactionsSummary(filters: StatementFilters) {
  return useQuery({
    queryKey: [...TRANSACTIONS_QUERY_KEY, 'summary', filters],
    queryFn: () => getTransactionsSummary(filters),
    placeholderData: keepPreviousData,
  });
}
