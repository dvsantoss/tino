import { CATEGORY_COLORS } from '@repo/shared';

import type { DatabaseClient } from '../client.js';

type DefaultCategory = { name: string; type: 'EXPENSE' | 'INCOME'; color: string };

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: 'Moradia', type: 'EXPENSE', color: CATEGORY_COLORS.housing },
  { name: 'Alimentação', type: 'EXPENSE', color: CATEGORY_COLORS.food },
  { name: 'Transporte', type: 'EXPENSE', color: CATEGORY_COLORS.transport },
  { name: 'Lazer', type: 'EXPENSE', color: CATEGORY_COLORS.leisure },
  { name: 'Saúde', type: 'EXPENSE', color: CATEGORY_COLORS.health },
  { name: 'Assinaturas', type: 'EXPENSE', color: CATEGORY_COLORS.subscriptions },
  { name: 'Outros', type: 'EXPENSE', color: CATEGORY_COLORS.other },
  { name: 'Salário', type: 'INCOME', color: CATEGORY_COLORS.income },
  { name: 'Freelas', type: 'INCOME', color: CATEGORY_COLORS.income },
];

/** Cria as categorias padrão que o usuário ainda não tem (mesmo nome e tipo, sem pai). */
export async function createDefaultCategories(
  db: Pick<DatabaseClient, 'category'>,
  userId: string,
): Promise<void> {
  const existing = await db.category.findMany({
    where: { userId, parentId: null },
    select: { name: true, type: true },
  });
  const has = new Set(existing.map((c) => `${c.type}:${c.name}`));
  const missing = DEFAULT_CATEGORIES.filter((c) => !has.has(`${c.type}:${c.name}`));
  if (missing.length === 0) return;

  await db.category.createMany({ data: missing.map((c) => ({ ...c, userId })) });
}
