import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { IMPORTS_QUERY_KEY } from '@/domains/imports/hooks/useImportBatch';
import { createImport, undoImport } from '@/domains/imports/services/imports';
import { invalidateTransactionQueries } from '@/domains/transactions/hooks/useCreateTransaction';

// Importar e desfazer mudam saldo, extrato, orçamentos, dashboard e tags, como um lançamento
function invalidateImportQueries(queryClient: QueryClient) {
  queryClient.removeQueries({ queryKey: IMPORTS_QUERY_KEY });
  return invalidateTransactionQueries(queryClient);
}

export function useCreateImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createImport,
    onSuccess: () => invalidateImportQueries(queryClient),
  });
}

export function useUndoImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: undoImport,
    onSuccess: () => invalidateImportQueries(queryClient),
  });
}
