import { useMutation, useQueryClient } from '@tanstack/react-query';

import { BUDGETS_QUERY_KEY } from '@/domains/budgets/hooks/useBudgets';
import {
  copyBudgets,
  saveBudgets,
  type CopyBudgetsPayload,
  type MonthBudgets,
} from '@/domains/budgets/services/budgets';

function useInvalidateBudgets() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: BUDGETS_QUERY_KEY });
}

// Também desfaz a cópia: o "antes" volta pelo mesmo PUT
export function useSaveBudgets() {
  const invalidate = useInvalidateBudgets();
  return useMutation({
    mutationFn: (months: MonthBudgets[]) => saveBudgets(months),
    onSuccess: invalidate,
  });
}

export function useCopyBudgets() {
  const invalidate = useInvalidateBudgets();
  return useMutation({
    mutationFn: (payload: CopyBudgetsPayload) => copyBudgets(payload),
    onSuccess: invalidate,
  });
}
