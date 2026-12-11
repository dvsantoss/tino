import { isMonthKey, type MonthKey } from '@repo/shared';

// Nome na URL em pt-BR, como a rota (/orcamentos?mes=2026-11)
export const BUDGET_MONTH_PARAM = 'mes';

type ReadableParams = { get: (name: string) => string | null };

// Mês inválido ou ausente vira o mês atual
export function parseBudgetMonth(params: ReadableParams, currentMonth: MonthKey): MonthKey {
  const value = params.get(BUDGET_MONTH_PARAM);
  return value && isMonthKey(value) ? value : currentMonth;
}

// O mês atual é o padrão e não aparece na URL
export function serializeBudgetMonth(month: MonthKey, currentMonth: MonthKey): string {
  return month === currentMonth ? '' : `${BUDGET_MONTH_PARAM}=${month}`;
}
