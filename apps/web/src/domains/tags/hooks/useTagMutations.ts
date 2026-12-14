import { useMutation, useQueryClient } from '@tanstack/react-query';

import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import { TAGS_QUERY_KEY } from '@/domains/tags/hooks/useTags';
import { deleteTag, renameTag } from '@/domains/tags/services/tags';
import { TRANSACTIONS_QUERY_KEY } from '@/domains/transactions/hooks/useCreateTransaction';

// O nome aparece no extrato e no detalhe; a Visão geral também lê as transações
function useInvalidateTagged() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [TAGS_QUERY_KEY, TRANSACTIONS_QUERY_KEY, DASHBOARD_QUERY_KEY].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useRenameTag() {
  const invalidate = useInvalidateTagged();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => renameTag(id, name),
    onSuccess: invalidate,
  });
}

export function useDeleteTag() {
  const invalidate = useInvalidateTagged();
  return useMutation({ mutationFn: deleteTag, onSuccess: invalidate });
}
