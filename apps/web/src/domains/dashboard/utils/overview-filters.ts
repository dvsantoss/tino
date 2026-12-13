import type { MonthKey } from '@repo/shared';

import { parseBudgetMonth, serializeBudgetMonth } from '@/domains/budgets/utils/budget-month';
import type { OverviewFilters } from '@/domains/dashboard/services/dashboard';
import {
  DEFAULT_TREND_CHART,
  serializeTrendChart,
  type TrendChartType,
} from '@/domains/dashboard/utils/trend-chart-type';

// Mesmo nome do filtro de conta do extrato (/transacoes?conta=a,b)
export const OVERVIEW_ACCOUNTS_PARAM = 'conta';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ReadableParams = { get: (name: string) => string | null };

// Mês inválido vira o atual; id malformado ou repetido sai da lista
export function parseOverviewFilters(
  params: ReadableParams,
  currentMonth: MonthKey,
): OverviewFilters {
  const ids = (params.get(OVERVIEW_ACCOUNTS_PARAM) ?? '').split(',').map((id) => id.trim());
  return {
    month: parseBudgetMonth(params, currentMonth),
    accountIds: [...new Set(ids)].filter((id) => UUID.test(id)),
  };
}

// O mês atual, "todas as contas" e "Receitas × despesas" são o padrão e não aparecem na URL
export function serializeOverviewFilters(
  { month, accountIds }: OverviewFilters,
  currentMonth: MonthKey,
  chart: TrendChartType = DEFAULT_TREND_CHART,
): string {
  const parts = [serializeBudgetMonth(month, currentMonth)];
  if (accountIds.length > 0) parts.push(`${OVERVIEW_ACCOUNTS_PARAM}=${accountIds.join(',')}`);
  parts.push(serializeTrendChart(chart));
  return parts.filter(Boolean).join('&');
}
