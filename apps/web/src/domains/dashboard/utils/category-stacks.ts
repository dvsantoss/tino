import type { MonthKey } from '@repo/shared';

import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';

export const OTHERS_SERIES_ID = 'others';

// color null = "Outras", pintada com o token neutro
export type CategorySeries = { id: string; name: string; color: string | null };

export type CategorySegment = { seriesId: string; amount: number };

// Segmentos na ordem das séries (a maior embaixo), sem os zerados
export type CategoryStack = { month: MonthKey; total: number; segments: CategorySegment[] };

export type CategoryStacks = { series: CategorySeries[]; stacks: CategoryStack[] };

const CATEGORY_LIMIT = 5;

// As categorias com mais despesa nos meses visíveis têm cor própria; as demais somam em "Outras"
export function buildCategoryStacks(
  months: MonthKey[],
  { categories, expenses }: Pick<DashboardTrends, 'categories' | 'expenses'>,
  limit = CATEGORY_LIMIT,
): CategoryStacks {
  const visible = new Set(months);
  const inWindow = expenses.filter((expense) => visible.has(expense.month));

  const totals = new Map<string, number>();
  for (const { categoryId, amount } of inWindow) {
    totals.set(categoryId, (totals.get(categoryId) ?? 0) + amount);
  }
  const ranked = categories
    .filter((category) => (totals.get(category.id) ?? 0) > 0)
    .sort(
      (a, b) =>
        (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0) || a.name.localeCompare(b.name, 'pt-BR'),
    );

  const own = ranked.length > limit ? ranked.slice(0, limit) : ranked;
  const ownIds = new Set(own.map((category) => category.id));
  const series: CategorySeries[] = own.map(({ id, name, color }) => ({ id, name, color }));
  if (ranked.length > limit) series.push({ id: OTHERS_SERIES_ID, name: 'Outras', color: null });

  const stacks = months.map((month) => {
    const amounts = new Map<string, number>();
    for (const expense of inWindow) {
      if (expense.month !== month) continue;
      const seriesId = ownIds.has(expense.categoryId) ? expense.categoryId : OTHERS_SERIES_ID;
      amounts.set(seriesId, (amounts.get(seriesId) ?? 0) + expense.amount);
    }
    const segments = series
      .map(({ id }) => ({ seriesId: id, amount: amounts.get(id) ?? 0 }))
      .filter((segment) => segment.amount > 0);
    return {
      month,
      total: segments.reduce((sum, segment) => sum + segment.amount, 0),
      segments,
    };
  });

  return { series, stacks };
}
