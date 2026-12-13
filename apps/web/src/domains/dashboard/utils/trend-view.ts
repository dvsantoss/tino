import { toMonthKey } from '@repo/shared';

import type { DashboardTrends, TrendMonth } from '@/domains/dashboard/services/dashboard';
import {
  buildCategoryStacks,
  type CategoryStacks,
} from '@/domains/dashboard/utils/category-stacks';
import type { TrendChartType } from '@/domains/dashboard/utils/trend-chart-type';
import { trendScale, type TrendScale } from '@/domains/dashboard/utils/trend-scale';
import { visibleMonths } from '@/domains/dashboard/utils/trend-months';

export type TrendView = {
  months: TrendMonth[];
  // Índice do mês da tela entre os visíveis
  selectedIndex: number;
  scale: TrendScale;
  stacks: CategoryStacks;
};

// O que o gráfico escolhido desenha: os meses visíveis e a escala dos valores dele
export function buildTrendView(
  trends: DashboardTrends,
  chart: TrendChartType,
  isDesktop: boolean,
): TrendView {
  const months = visibleMonths(trends.months, isDesktop, trends.month, toMonthKey(trends.today));
  const stacks = buildCategoryStacks(
    months.map((item) => item.month),
    trends,
  );
  const values = {
    'income-expense': months.flatMap((item) => [item.income, item.expense]),
    balance: months.flatMap((item) => (item.balance === null ? [] : [item.balance])),
    categories: stacks.stacks.map((stack) => stack.total),
  }[chart];

  return {
    months,
    selectedIndex: months.findIndex((item) => item.month === trends.month),
    scale: trendScale(values),
    stacks,
  };
}
