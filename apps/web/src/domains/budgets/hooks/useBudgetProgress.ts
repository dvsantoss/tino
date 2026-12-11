import type { MonthKey } from '@repo/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { BUDGETS_QUERY_KEY } from '@/domains/budgets/hooks/useBudgets';
import { getBudgetProgress } from '@/domains/budgets/services/budgets';

// Gasto, comprometido e histórico do mês; lançar, editar ou excluir transação invalida pelo prefixo
export function useBudgetProgress(month: MonthKey) {
  return useQuery({
    queryKey: [...BUDGETS_QUERY_KEY, 'progress', month],
    queryFn: () => getBudgetProgress(month),
    placeholderData: keepPreviousData,
  });
}
