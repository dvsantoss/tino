import type { MonthKey } from '@repo/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getBudgets } from '@/domains/budgets/services/budgets';

// Prefixo de tudo que é orçamento: as mutações invalidam por ele
export const BUDGETS_QUERY_KEY = ['budgets'] as const;

export function useBudgets(month: MonthKey) {
  return useQuery({
    queryKey: [...BUDGETS_QUERY_KEY, 'month', month],
    queryFn: () => getBudgets(month),
    // Trocar de mês não pisca a tabela
    placeholderData: keepPreviousData,
  });
}
