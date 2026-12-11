import {
  fromDbDate,
  lastMonths,
  monthEnd,
  monthKeyToDate,
  shiftMonthKey,
  toDbDate,
  toMonthKey,
  today,
  type IsoDate,
  type MonthKey,
} from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';

export const PROGRESS_HISTORY_MONTHS = 6;

export type MonthHistory = { month: MonthKey; spent: number; budget: number | null };

export type CategoryProgress = {
  categoryId: string;
  spent: number;
  committed: number;
  history: MonthHistory[];
};

export type Commitment = {
  id: string;
  date: IsoDate;
  description: string;
  amount: number;
  categoryId: string;
};

export type BudgetProgress = {
  month: MonthKey;
  today: IsoDate;
  categories: CategoryProgress[];
  daily: { date: IsoDate; amount: number }[];
  commitments: Commitment[];
  nextMonthCommitted: number;
};

// Gasto é a despesa até `day`; comprometido, a despesa depois dele. Centavos sem sinal
export async function getBudgetProgress(
  userId: string,
  month: MonthKey,
  day: IsoDate = today(),
): Promise<BudgetProgress> {
  const { months: periods, period } = lastMonths(PROGRESS_HISTORY_MONTHS, monthKeyToDate(month));
  const historyMonths = periods.map(({ start }) => toMonthKey(start));
  const nextMonth = shiftMonthKey(month, 1);
  const monthPeriod = periods.at(-1)!;

  const [categories, budgets, groups, futureExpenses] = await Promise.all([
    prisma.category.findMany({
      where: { userId, type: 'EXPENSE' },
      select: { id: true, parentId: true },
      orderBy: { id: 'asc' },
    }),
    prisma.budget.findMany({
      where: { userId, month: { in: historyMonths.map((key) => toDbDate(monthKeyToDate(key))) } },
      select: { categoryId: true, month: true, amount: true },
    }),
    prisma.transaction.groupBy({
      by: ['categoryId', 'date'],
      where: {
        userId,
        type: 'EXPENSE',
        date: {
          gte: toDbDate(period.start),
          lte: toDbDate(monthEnd(monthKeyToDate(nextMonth))),
        },
      },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        type: 'EXPENSE',
        date: {
          gt: toDbDate(day),
          gte: toDbDate(monthPeriod.start),
          lte: toDbDate(monthPeriod.end),
        },
      },
      select: { id: true, date: true, description: true, amount: true, categoryId: true },
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
    }),
  ]);

  // Subcategoria soma na principal
  const mainOf = new Map(categories.map(({ id, parentId }) => [id, parentId ?? id]));
  const mains = categories.filter((category) => !category.parentId).map(({ id }) => id);

  const budgetOf = new Map(
    budgets.map(({ categoryId, month: value, amount }) => [
      `${categoryId}:${toMonthKey(fromDbDate(value))}`,
      amount,
    ]),
  );
  const progress = new Map(
    mains.map((categoryId) => [
      categoryId,
      {
        categoryId,
        spent: 0,
        committed: 0,
        history: historyMonths.map((key) => ({
          month: key,
          spent: 0,
          budget: budgetOf.get(`${categoryId}:${key}`) ?? null,
        })),
      },
    ]),
  );
  const daily = new Map<IsoDate, number>();
  let nextMonthCommitted = 0;

  for (const { categoryId, date, _sum } of groups) {
    const main = categoryId ? progress.get(mainOf.get(categoryId) ?? '') : undefined;
    if (!main) continue;
    const dateKey = fromDbDate(date);
    const dateMonth = toMonthKey(dateKey);
    const amount = Math.abs(_sum.amount ?? 0);
    const isFuture = dateKey > day;

    if (dateMonth === nextMonth) {
      if (isFuture) nextMonthCommitted += amount;
      continue;
    }
    if (!isFuture) main.history.find((item) => item.month === dateMonth)!.spent += amount;
    if (dateMonth !== month) continue;

    if (isFuture) main.committed += amount;
    else main.spent += amount;
    if (budgetOf.has(`${main.categoryId}:${month}`)) {
      daily.set(dateKey, (daily.get(dateKey) ?? 0) + amount);
    }
  }

  return {
    month,
    today: day,
    categories: [...progress.values()],
    daily: [...daily]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date, amount })),
    commitments: futureExpenses.flatMap(({ id, date, description, amount, categoryId }) => {
      const main = categoryId ? mainOf.get(categoryId) : undefined;
      if (!main) return [];
      return [
        { id, date: fromDbDate(date), description, amount: Math.abs(amount), categoryId: main },
      ];
    }),
    nextMonthCommitted,
  };
}
