import type { MonthKey } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';

import { BUDGETS_QUERY_KEY } from '@/domains/budgets/hooks/useBudgets';
import { getBudgetMonths } from '@/domains/budgets/services/budgets';

// Total de cada um dos 12 meses a partir de `from`, para a grade da cópia
export function useBudgetMonths(from: MonthKey, enabled: boolean) {
  return useQuery({
    queryKey: [...BUDGETS_QUERY_KEY, 'months', from],
    queryFn: () => getBudgetMonths(from),
    enabled,
  });
}
