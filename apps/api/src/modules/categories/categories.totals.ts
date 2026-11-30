import type { CategoryType } from '@repo/shared';

export type CategoryTotals = {
  // Todas as transações, em qualquer data
  transactionCount: number;
  // Só o mês corrente
  monthCount: number;
  // Centavos, sempre positivo (despesa guarda valor negativo)
  monthTotal: number;
};

// Resultado de um groupBy por categoria: quantidade e soma com sinal
export type TransactionGroup = { categoryId: string | null; count: number; sum: number };

type CategoryNode = { id: string; parentId: string | null; type: CategoryType };

const EMPTY = { count: 0, sum: 0 };

// A categoria soma as próprias transações e as das subcategorias
export function buildCategoryTotals(
  categories: CategoryNode[],
  allTime: TransactionGroup[],
  month: TransactionGroup[],
): Map<string, CategoryTotals> {
  const allTimeById = indexGroups(allTime);
  const monthById = indexGroups(month);

  const sumWithChildren = (index: Map<string, typeof EMPTY>, category: CategoryNode) => {
    const total = { ...(index.get(category.id) ?? EMPTY) };
    for (const child of categories) {
      if (child.parentId !== category.id) continue;
      const own = index.get(child.id) ?? EMPTY;
      total.count += own.count;
      total.sum += own.sum;
    }
    return total;
  };

  return new Map(
    categories.map((category) => {
      const monthSum = sumWithChildren(monthById, category);
      return [
        category.id,
        {
          transactionCount: sumWithChildren(allTimeById, category).count,
          monthCount: monthSum.count,
          // 0 - x evita o -0 quando não há lançamentos
          monthTotal: category.type === 'EXPENSE' ? 0 - monthSum.sum : monthSum.sum,
        },
      ];
    }),
  );
}

function indexGroups(groups: TransactionGroup[]): Map<string, typeof EMPTY> {
  const index = new Map<string, typeof EMPTY>();
  for (const { categoryId, count, sum } of groups) {
    if (categoryId) index.set(categoryId, { count, sum });
  }
  return index;
}
