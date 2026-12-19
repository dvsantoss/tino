import { useQuery } from '@tanstack/react-query';

import { getImportBatch } from '@/domains/imports/services/imports';

export const IMPORTS_QUERY_KEY = ['imports'] as const;

export function importBatchKey(id: string) {
  return [...IMPORTS_QUERY_KEY, id] as const;
}

// O QueryClient já não tenta de novo em 404 (lote desfeito ou de outro usuário)
export function useImportBatch(id: string | null) {
  return useQuery({
    queryKey: importBatchKey(id ?? ''),
    queryFn: () => getImportBatch(id!),
    enabled: id !== null,
  });
}
