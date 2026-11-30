import type { Category } from '@/domains/categories/services/categories';

export type DeleteTarget = { id: string; label: string };

// Destino da exclusão: mesmo tipo, sem a categoria excluída nem as subcategorias dela
export function getDeleteTargets(categories: Category[], category: Category): DeleteTarget[] {
  const excluded = new Set([
    category.id,
    ...categories.filter((child) => child.parentId === category.id).map((child) => child.id),
  ]);
  const parentNames = new Map(categories.map((item) => [item.id, item.name]));

  return categories
    .filter((item) => item.type === category.type && !excluded.has(item.id))
    .map((item) => ({
      id: item.id,
      label: item.parentId ? `${parentNames.get(item.parentId)} › ${item.name}` : item.name,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}
