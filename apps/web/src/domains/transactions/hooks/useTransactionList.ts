import type { Period } from '@repo/shared';
import { useInfiniteQuery } from '@tanstack/react-query';

import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import { listTransactions } from '@/domains/transactions/services/transactions';

// Sob o prefixo de transações: lançar uma transação refaz todas as páginas carregadas
export function useTransactionList(period: Period) {
  return useInfiniteQuery({
    queryKey: [...TRANSACTIONS_QUERY_KEY, 'list', period],
    queryFn: ({ pageParam }) => listTransactions(period, pageParam),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset,
  });
}
