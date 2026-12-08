import { useQuery } from '@tanstack/react-query';

import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';
import { getTransaction } from '@/domains/transactions/services/transactions';

// Sob o prefixo de transações: criar, editar e excluir também refazem o detalhe
export function transactionDetailKey(id: string) {
  return [...TRANSACTIONS_QUERY_KEY, 'detail', id] as const;
}

export function useTransactionDetail(id: string | null) {
  return useQuery({
    queryKey: transactionDetailKey(id ?? ''),
    queryFn: () => getTransaction(id!),
    enabled: id !== null,
  });
}
