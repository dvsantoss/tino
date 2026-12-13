import { useQuery } from '@tanstack/react-query';

import { CATEGORIES_QUERY_KEY } from '@/domains/categories/hooks/useCategories';
import { getCategoryDetail } from '@/domains/categories/services/categories';

// Sob ['categories']: toda mutação que invalida a lista invalida o detalhe junto
export function useCategoryDetail(id: string) {
  return useQuery({
    queryKey: [...CATEGORIES_QUERY_KEY, id, 'detail'],
    queryFn: () => getCategoryDetail(id),
  });
}
