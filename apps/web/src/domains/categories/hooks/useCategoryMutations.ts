import { useMutation, useQueryClient } from '@tanstack/react-query';

import { BUDGETS_QUERY_KEY } from '@/domains/budgets/hooks/useBudgets';
import { CATEGORIES_QUERY_KEY } from '@/domains/categories/hooks/useCategories';
import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';
import {
  createCategory,
  deleteCategory,
  updateCategory,
  type UpdateCategoryPayload,
} from '@/domains/categories/services/categories';

function useInvalidateCategories() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({ mutationFn: createCategory, onSuccess: invalidate });
}

// Nome e cor aparecem no gráfico da Visão geral
export function useUpdateCategory() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCategoryPayload }) =>
      updateCategory(id, payload),
    onSuccess: () =>
      Promise.all([invalidate(), queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY })]),
  });
}

// Excluir leva junto os orçamentos da categoria e pode mover despesas para outra
export function useDeleteCategory() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, moveTo }: { id: string; moveTo?: string }) => deleteCategory(id, moveTo),
    onSuccess: () =>
      Promise.all([
        invalidate(),
        queryClient.invalidateQueries({ queryKey: BUDGETS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]),
  });
}
