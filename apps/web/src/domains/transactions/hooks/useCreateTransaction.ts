import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { ACCOUNTS_QUERY_KEY } from '@/domains/accounts/hooks/useAccounts';
import { CATEGORIES_QUERY_KEY } from '@/domains/categories/hooks/useCategories';
import { createTransaction } from '@/domains/transactions/services/transactions';

export const TRANSACTIONS_QUERY_KEY = ['transactions'] as const;

// Saldo, histórico e patrimônio (prefixo de contas), totais das categorias, o extrato e o detalhe
export function invalidateTransactionQueries(queryClient: QueryClient) {
  return Promise.all(
    [ACCOUNTS_QUERY_KEY, CATEGORIES_QUERY_KEY, TRANSACTIONS_QUERY_KEY].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTransaction,
    onSuccess: () => invalidateTransactionQueries(queryClient),
  });
}
