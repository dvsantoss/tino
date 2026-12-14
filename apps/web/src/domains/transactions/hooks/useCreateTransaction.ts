import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { ACCOUNTS_QUERY_KEY } from '@/domains/accounts/hooks/useAccounts';
import { BUDGETS_QUERY_KEY } from '@/domains/budgets/hooks/useBudgets';
import { CATEGORIES_QUERY_KEY } from '@/domains/categories/hooks/useCategories';
import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { TAGS_QUERY_KEY } from '@/domains/tags/hooks/useTags';
import { createTransaction } from '@/domains/transactions/services/transactions';

export const TRANSACTIONS_QUERY_KEY = ['transactions'] as const;

// Saldo e patrimônio (contas), totais das categorias, o extrato, o detalhe, os orçamentos, a visão geral e as tags
export function invalidateTransactionQueries(queryClient: QueryClient) {
  return Promise.all(
    [
      ACCOUNTS_QUERY_KEY,
      CATEGORIES_QUERY_KEY,
      TRANSACTIONS_QUERY_KEY,
      BUDGETS_QUERY_KEY,
      DASHBOARD_QUERY_KEY,
      TAGS_QUERY_KEY,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTransaction,
    onSuccess: () => invalidateTransactionQueries(queryClient),
  });
}
