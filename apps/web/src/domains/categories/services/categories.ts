import type { CategoryType } from '@repo/shared';

import { api } from '@/shared/lib/api';

export type Category = {
  id: string;
  parentId: string | null;
  name: string;
  type: CategoryType;
  color: string;
  // Todas as transações; a categoria soma as das subcategorias
  transactionCount: number;
  // Lançamentos do mês corrente
  monthCount: number;
  // Centavos, sempre positivo
  monthTotal: number;
};

// Categoria leva tipo e cor; subcategoria só o nome e o pai (herda o resto)
export type CreateCategoryPayload =
  { name: string; type: CategoryType; color: string } | { name: string; parentId: string };

export type UpdateCategoryPayload = Partial<Pick<Category, 'name' | 'color'>>;

export async function listCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories');
  return data;
}

export async function createCategory(payload: CreateCategoryPayload): Promise<Category> {
  const { data } = await api.post<Category>('/categories', payload);
  return data;
}

export async function updateCategory(
  id: string,
  payload: UpdateCategoryPayload,
): Promise<Category> {
  const { data } = await api.patch<Category>(`/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: string, moveTo?: string): Promise<void> {
  await api.delete(`/categories/${id}`, { params: moveTo ? { moveTo } : undefined });
}
