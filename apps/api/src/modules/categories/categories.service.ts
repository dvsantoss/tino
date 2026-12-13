import type { Category as CategoryRecord } from '@repo/database';
import { CATEGORY_MESSAGES, monthPeriod, toDbDate, today, type CategoryType } from '@repo/shared';

import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from '@modules/categories/categories.schema.js';

import {
  buildCategoryTotals,
  type CategoryTotals,
  type TransactionGroup,
} from '@modules/categories/categories.totals.js';
import { prisma } from '@shared/database/prisma.js';
import { ConflictError, NotFoundError, ValidationError } from '@shared/errors/http-error.js';

export type CategoryResponse = CategoryTotals & {
  id: string;
  parentId: string | null;
  name: string;
  type: CategoryType;
  color: string;
};

export async function listCategories(userId: string): Promise<CategoryResponse[]> {
  const categories = await prisma.category.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  const totals = await getTotals(userId, categories);

  return categories.map((category) => toCategoryResponse(category, totals.get(category.id)!));
}

async function getTotals(userId: string, categories: CategoryRecord[]) {
  const { start, end } = monthPeriod(today());
  const [allTime, month] = await Promise.all([
    groupByCategory(userId),
    groupByCategory(userId, { date: { gte: toDbDate(start), lte: toDbDate(end) } }),
  ]);

  return buildCategoryTotals(categories, allTime, month);
}

async function groupByCategory(
  userId: string,
  extraWhere: { date?: { gte: Date; lte: Date } } = {},
): Promise<TransactionGroup[]> {
  const groups = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: { userId, categoryId: { not: null }, ...extraWhere },
    _count: { _all: true },
    _sum: { amount: true },
  });

  return groups.map((group) => ({
    categoryId: group.categoryId,
    count: group._count._all,
    sum: group._sum.amount ?? 0,
  }));
}

function toCategoryResponse(category: CategoryRecord, totals: CategoryTotals): CategoryResponse {
  return {
    id: category.id,
    parentId: category.parentId,
    name: category.name,
    type: category.type,
    color: category.color,
    ...totals,
  };
}

export async function createCategory(
  userId: string,
  input: CreateCategoryInput,
): Promise<CategoryResponse> {
  const parent = input.parentId ? await findOwnedCategory(userId, input.parentId) : null;
  if (parent?.parentId) throw new ValidationError(CATEGORY_MESSAGES.nestedSubcategory);

  // Subcategoria herda tipo e cor do pai; o schema garante os dois quando não há pai
  const type = parent?.type ?? input.type!;
  const color = parent?.color ?? input.color!;
  await ensureNameAvailable(userId, { name: input.name, type, parentId: parent?.id ?? null });

  const category = await prisma.category.create({
    data: { userId, parentId: parent?.id, name: input.name, type, color },
  });

  // Categoria nova não tem transações
  return toCategoryResponse(category, { transactionCount: 0, monthCount: 0, monthTotal: 0 });
}

export async function updateCategory(
  userId: string,
  id: string,
  input: UpdateCategoryInput,
): Promise<CategoryResponse> {
  const current = await findOwnedCategory(userId, id);
  if (input.color !== undefined && current.parentId) {
    throw new ValidationError(CATEGORY_MESSAGES.subcategoryColor);
  }
  if (input.name !== undefined) {
    await ensureNameAvailable(
      userId,
      { name: input.name, type: current.type, parentId: current.parentId },
      id,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.category.update({ where: { id }, data: input });
    // As subcategorias acompanham a cor da categoria
    if (input.color !== undefined) {
      await tx.category.updateMany({
        where: { parentId: id, userId },
        data: { color: input.color },
      });
    }
  });

  const categories = await listCategories(userId);
  return categories.find((category) => category.id === id)!;
}

export async function findOwnedCategory(userId: string, id: string): Promise<CategoryRecord> {
  const category = await prisma.category.findFirst({ where: { id, userId } });
  if (!category) throw new NotFoundError(CATEGORY_MESSAGES.notFound);

  return category;
}

// Mesmo usuário, tipo e pai; compara sem diferenciar maiúsculas
async function ensureNameAvailable(
  userId: string,
  { name, type, parentId }: { name: string; type: CategoryType; parentId: string | null },
  exceptId?: string,
) {
  const taken = await prisma.category.findFirst({
    where: {
      userId,
      type,
      parentId,
      name: { equals: name, mode: 'insensitive' },
      ...(exceptId && { id: { not: exceptId } }),
    },
    select: { id: true },
  });

  if (taken) throw new ConflictError(CATEGORY_MESSAGES.nameTaken);
}

export async function deleteCategory(userId: string, id: string, moveTo?: string): Promise<void> {
  const category = await findOwnedCategory(userId, id);
  const children = await prisma.category.findMany({
    where: { parentId: id, userId },
    select: { id: true },
  });
  const ids = [id, ...children.map((child) => child.id)];

  const transactions = await prisma.transaction.count({ where: { categoryId: { in: ids } } });
  if (transactions > 0) {
    if (!moveTo) throw new ValidationError(CATEGORY_MESSAGES.moveToRequired);
    await ensureValidDestination(userId, moveTo, category.type, ids);
  }

  await prisma.$transaction(async (tx) => {
    if (transactions > 0) {
      await tx.transaction.updateMany({
        where: { categoryId: { in: ids } },
        data: { categoryId: moveTo },
      });
    }
    await tx.budget.deleteMany({ where: { categoryId: { in: ids } } });
    // O pai não pode sair antes dos filhos (onDelete: NoAction)
    await tx.category.deleteMany({ where: { parentId: id } });
    await tx.category.delete({ where: { id } });
  });
}

// Do usuário, do mesmo tipo e fora da categoria excluída e das subcategorias dela
async function ensureValidDestination(
  userId: string,
  moveTo: string,
  type: CategoryType,
  excludedIds: string[],
) {
  const destination = await prisma.category.findFirst({
    where: { AND: [{ id: moveTo }, { id: { notIn: excludedIds } }], userId, type },
    select: { id: true },
  });
  if (!destination) throw new ValidationError(CATEGORY_MESSAGES.moveToInvalid);
}
