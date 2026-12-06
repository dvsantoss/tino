import type { EntryType } from '@repo/shared';

import type { Category } from '@/domains/categories/services/categories';
import { buildCategoryTree, type CategoryNode } from '@/domains/categories/utils/category-tree';

// Mesma ordem da tela de Categorias, só do tipo da transação
export function categoryOptions(categories: Category[], type: EntryType): CategoryNode[] {
  return buildCategoryTree(categories, type);
}

// O chip marcado na primeira fileira: a categoria escolhida ou o pai da subcategoria
export function topLevelIdOf(categories: Category[], categoryId: string): string | null {
  const selected = categories.find((category) => category.id === categoryId);
  return selected ? (selected.parentId ?? selected.id) : null;
}

export function subcategoriesOf(categories: Category[], parentId: string | null): Category[] {
  if (!parentId) return [];
  return (
    categoryOptions(
      categories,
      categories.find((category) => category.id === parentId)?.type ?? 'EXPENSE',
    ).find(({ category }) => category.id === parentId)?.subcategories ?? []
  );
}

// "Lazer" ou "Lazer › Shows"
export function categoryLabel(categories: Category[], categoryId: string): string {
  const selected = categories.find((category) => category.id === categoryId);
  if (!selected) return '';
  const parent = categories.find((category) => category.id === selected.parentId);
  return parent ? `${parent.name} › ${selected.name}` : selected.name;
}
