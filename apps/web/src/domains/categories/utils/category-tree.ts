import type { CategoryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';

export type CategoryNode = { category: Category; subcategories: Category[] };

// Maior total do mês primeiro; empate por nome
function byTotalThenName(a: Category, b: Category): number {
  return b.monthTotal - a.monthTotal || a.name.localeCompare(b.name, 'pt-BR');
}

export function buildCategoryTree(categories: Category[], type: CategoryType): CategoryNode[] {
  return categories
    .filter((category) => category.type === type && category.parentId === null)
    .sort(byTotalThenName)
    .map((category) => ({
      category,
      subcategories: categories
        .filter((child) => child.parentId === category.id)
        .sort(byTotalThenName),
    }));
}

// Só as de primeiro nível entram na contagem das abas
export function countByType(categories: Category[]): Record<CategoryType, number> {
  const count = { EXPENSE: 0, INCOME: 0 };
  for (const category of categories) {
    if (category.parentId === null) count[category.type] += 1;
  }
  return count;
}

// Mantém a seleção se ela ainda existe na aba; senão cai na primeira da lista
export function resolveSelectedId(tree: CategoryNode[], selectedId: string | null): string | null {
  const exists = tree.some(
    ({ category, subcategories }) =>
      category.id === selectedId || subcategories.some((child) => child.id === selectedId),
  );
  return exists ? selectedId : (tree[0]?.category.id ?? null);
}

// A categoria aberta na lista: a selecionada, ou o pai da subcategoria selecionada
export function expandedCategoryId(categories: Category[], selectedId: string | null) {
  const selected = categories.find((category) => category.id === selectedId);
  return selected?.parentId ?? selected?.id ?? null;
}
