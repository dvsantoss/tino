import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';

import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import { listTransactions } from '@/domains/transactions/services/transactions';
import type { StatementFilters } from '@/domains/transactions/utils/statement-filters';

// Sob o prefixo de transações: lançar uma transação refaz todas as páginas carregadas.
// Trocar um filtro troca a chave e recomeça da primeira página
export function useTransactionList(filters: StatementFilters) {
  return useInfiniteQuery({
    queryKey: [...TRANSACTIONS_QUERY_KEY, 'list', filters],
    queryFn: ({ pageParam }) => listTransactions(filters, pageParam),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset,
    // Mantém o resultado anterior enquanto o novo filtro carrega
    placeholderData: keepPreviousData,
  });
}
