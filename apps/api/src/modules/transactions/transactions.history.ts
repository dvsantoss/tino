import {
  fromDbDate,
  lastMonths,
  monthStart,
  toDbDate,
  type EntryType,
  type IsoDate,
} from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';

export const CATEGORY_HISTORY_MONTHS = 6;

export type CategoryHistory = {
  // A categoria principal: a subcategoria entra na soma dela
  name: string;
  color: string;
  // Do mais antigo ao mês da transação; centavos sem sinal, 0 no mês vazio
  months: { month: IsoDate; total: number }[];
};

type HistoryInput = { categoryId: string; type: EntryType; date: IsoDate };

// Total da categoria principal (com as subcategorias) nos meses que terminam no mês da data
export async function getCategoryHistory(
  userId: string,
  { categoryId, type, date }: HistoryInput,
): Promise<CategoryHistory> {
  const category = await prisma.category.findFirstOrThrow({
    where: { id: categoryId, userId },
    select: { name: true, color: true, parent: { select: { id: true, name: true, color: true } } },
  });
  const main = category.parent ?? { id: categoryId, name: category.name, color: category.color };
  const children = await prisma.category.findMany({
    where: { userId, parentId: main.id },
    select: { id: true },
  });

  const { months, period } = lastMonths(CATEGORY_HISTORY_MONTHS, date);
  const groups = await prisma.transaction.groupBy({
    by: ['date'],
    where: {
      userId,
      type,
      categoryId: { in: [main.id, ...children.map((child) => child.id)] },
      date: { gte: toDbDate(period.start), lte: toDbDate(period.end) },
    },
    _sum: { amount: true },
  });

  const totals = new Map(months.map(({ start }) => [start, 0]));
  for (const { date: day, _sum } of groups) {
    const month = monthStart(fromDbDate(day));
    totals.set(month, (totals.get(month) ?? 0) + Math.abs(_sum.amount ?? 0));
  }

  return {
    name: main.name,
    color: main.color,
    months: [...totals].map(([month, total]) => ({ month, total })),
  };
}
