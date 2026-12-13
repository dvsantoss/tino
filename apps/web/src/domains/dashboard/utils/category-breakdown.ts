import type { MonthKey } from '@repo/shared';

import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';

// share vai de 0 a 1: a parte da categoria no total do mês
export type CategorySlice = {
  id: string;
  name: string;
  color: string;
  amount: number;
  share: number;
};

export type CategoryBreakdown = { month: MonthKey; total: number; slices: CategorySlice[] };

export const MOBILE_VISIBLE_CATEGORIES = 5;

// Despesas do mês da tela por categoria principal, do maior valor para o menor
export function buildCategoryBreakdown(
  { categories, expenses }: Pick<DashboardTrends, 'categories' | 'expenses'>,
  month: MonthKey,
): CategoryBreakdown {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const rows = expenses.flatMap((expense) => {
    const category = byId.get(expense.categoryId);
    return expense.month === month && expense.amount > 0 && category
      ? [{ ...category, amount: expense.amount }]
      : [];
  });
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  const slices = rows
    .map((row) => ({ ...row, share: row.amount / total }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'pt-BR'));
  return { month, total, slices };
}

// As primeiras ficam à vista; o resto abre com "Mostrar mais"
export function splitVisible<T>(items: T[], limit: number): { visible: T[]; hidden: T[] } {
  return { visible: items.slice(0, limit), hidden: items.slice(limit) };
}
