import {
  fromDbDate,
  lastMonths,
  monthPeriod,
  monthStart,
  toDbDate,
  today,
  type IsoDate,
} from '@repo/shared';

import { groupPlaces, type Place } from '@modules/categories/categories.places.js';
import { findOwnedCategory } from '@modules/categories/categories.service.js';
import { prisma } from '@shared/database/prisma.js';

export const DETAIL_MONTHS = 12;

export type DetailMonth = { month: IsoDate; total: number; count: number };

// id null: lançamentos direto na categoria-pai ("Sem subcategoria")
export type DetailSubcategory = { id: string | null; name: string; total: number; count: number };

export type CategoryDetail = {
  id: string;
  // Dia 1 do mês atual
  month: IsoDate;
  // Do mais antigo ao atual; centavos sem sinal, 0 no mês vazio
  months: DetailMonth[];
  // Todas as categorias do mesmo tipo no mês atual
  typeMonthTotal: number;
  // Só em despesa de primeiro nível com orçamento no mês atual
  budget: number | null;
  subcategories: DetailSubcategory[];
  places: Place[];
};

// Números do painel: a categoria soma as subcategorias; a subcategoria só a si mesma
export async function getCategoryDetail(userId: string, id: string): Promise<CategoryDetail> {
  const category = await findOwnedCategory(userId, id);
  const isMain = category.parentId === null;
  const children = isMain
    ? await prisma.category.findMany({
        where: { userId, parentId: id },
        select: { id: true, name: true },
      })
    : [];

  const current = monthPeriod(today());
  const currentRange = { gte: toDbDate(current.start), lte: toDbDate(current.end) };
  const { months, period } = lastMonths(DETAIL_MONTHS, current.start);
  // O tipo da categoria já deixa as transferências de fora
  const where = {
    userId,
    type: category.type,
    categoryId: { in: [id, ...children.map((child) => child.id)] },
  };

  const [byDay, typeMonth, bySubcategory, budget, monthTransactions] = await Promise.all([
    prisma.transaction.groupBy({
      by: ['date'],
      where: { ...where, date: { gte: toDbDate(period.start), lte: toDbDate(period.end) } },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.transaction.aggregate({
      where: { userId, type: category.type, date: currentRange },
      _sum: { amount: true },
    }),
    children.length === 0
      ? []
      : prisma.transaction.groupBy({
          by: ['categoryId'],
          where: { ...where, date: currentRange },
          _sum: { amount: true },
          _count: { _all: true },
        }),
    isMain && category.type === 'EXPENSE'
      ? prisma.budget.findUnique({
          where: {
            userId_categoryId_month: { userId, categoryId: id, month: toDbDate(current.start) },
          },
          select: { amount: true },
        })
      : null,
    prisma.transaction.findMany({
      where: { ...where, date: currentRange },
      select: { description: true, amount: true, date: true, createdAt: true },
    }),
  ]);

  const totals = new Map(months.map(({ start }) => [start, { total: 0, count: 0 }]));
  for (const { date, _sum, _count } of byDay) {
    const month = totals.get(monthStart(fromDbDate(date)));
    if (!month) continue;
    month.total += Math.abs(_sum.amount ?? 0);
    month.count += _count._all;
  }

  const ownGroups = new Map(
    bySubcategory.map(({ categoryId, _sum, _count }) => [
      categoryId,
      { total: Math.abs(_sum.amount ?? 0), count: _count._all },
    ]),
  );

  return {
    id,
    month: current.start,
    months: [...totals].map(([month, { total, count }]) => ({ month, total, count })),
    typeMonthTotal: Math.abs(typeMonth._sum.amount ?? 0),
    budget: budget?.amount ?? null,
    subcategories: buildSubcategories(children, ownGroups.get(id), ownGroups),
    places: groupPlaces(
      monthTransactions.map((transaction) => ({
        ...transaction,
        date: fromDbDate(transaction.date),
      })),
    ),
  };
}

type Totals = { total: number; count: number };

// Todas as filhas, do maior para o menor; "Sem subcategoria" no fim, só com valor
function buildSubcategories(
  children: { id: string; name: string }[],
  parentOwn: Totals | undefined,
  groups: Map<string | null, Totals>,
): DetailSubcategory[] {
  if (children.length === 0) return [];

  const rows: DetailSubcategory[] = children
    .map(({ id, name }) => ({ id, name, ...(groups.get(id) ?? { total: 0, count: 0 }) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR'));

  if (parentOwn && parentOwn.total > 0)
    rows.push({ id: null, name: 'Sem subcategoria', ...parentOwn });
  return rows;
}
