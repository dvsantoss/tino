import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateTransactionQueries } from '@/domains/transactions/hooks/useCreateTransaction';
import { transactionDetailKey } from '@/domains/transactions/hooks/useTransactionDetail';
import { deleteTransaction } from '@/domains/transactions/services/transactions';

export function useDeleteTransaction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteTransaction(id),
    // O detalhe excluído sai do cache para não ser buscado de novo (seria um 404)
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: transactionDetailKey(id) });
      return invalidateTransactionQueries(queryClient);
    },
  });
}
