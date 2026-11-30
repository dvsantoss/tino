import { useMutation, useQueryClient } from '@tanstack/react-query';

import { CATEGORIES_QUERY_KEY } from '@/domains/categories/hooks/useCategories';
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

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCategoryPayload }) =>
      updateCategory(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, moveTo }: { id: string; moveTo?: string }) => deleteCategory(id, moveTo),
    onSuccess: invalidate,
  });
}
