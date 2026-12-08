import { useMutation, useQueryClient } from '@tanstack/react-query';

import { invalidateTransactionQueries } from '@/domains/transactions/hooks/useCreateTransaction';
import { transactionDetailKey } from '@/domains/transactions/hooks/useTransactionDetail';
import {
  updateTransaction,
  type UpdateTransactionPayload,
} from '@/domains/transactions/services/transactions';

export function useUpdateTransaction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateTransactionPayload) => updateTransaction(id, payload),
    // A resposta já é o detalhe gravado: o painel mostra na hora, sem esperar a nova busca
    onSuccess: (detail) => {
      queryClient.setQueryData(transactionDetailKey(id), detail);
      return invalidateTransactionQueries(queryClient);
    },
  });
}
