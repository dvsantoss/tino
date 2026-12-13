import type { CategoryType, IsoDate } from '@repo/shared';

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

export type CategoryDetailMonth = { month: IsoDate; total: number; count: number };

export type CategoryDetail = {
  id: string;
  // Dia 1 do mês atual, pelo relógio da API
  month: IsoDate;
  // 12 meses, do mais antigo ao atual; centavos sem sinal
  months: CategoryDetailMonth[];
  // Total do mês de todas as categorias do mesmo tipo
  typeMonthTotal: number;
  // Orçamento do mês atual; null em receita, subcategoria e sem orçamento
  budget: number | null;
  // id null: lançamentos direto na categoria-pai
  subcategories: { id: string | null; name: string; total: number; count: number }[];
  places: { description: string; count: number; total: number; lastDate: IsoDate }[];
};

// Categoria leva tipo e cor; subcategoria só o nome e o pai (herda o resto)
export type CreateCategoryPayload =
  { name: string; type: CategoryType; color: string } | { name: string; parentId: string };

export type UpdateCategoryPayload = Partial<Pick<Category, 'name' | 'color'>>;

export async function listCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>('/categories');
  return data;
}

export async function getCategoryDetail(id: string): Promise<CategoryDetail> {
  const { data } = await api.get<CategoryDetail>(`/categories/${id}/detail`);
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
