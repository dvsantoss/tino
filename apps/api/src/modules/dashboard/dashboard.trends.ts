import {
  fromDbDate,
  monthEnd,
  monthKeyToDate,
  monthWindowEnd,
  shiftMonthKey,
  toDbDate,
  today,
  toMonthKey,
  type IsoDate,
  type MonthKey,
} from '@repo/shared';

import {
  balanceAt,
  monthlyFlows,
  resolveOverviewAccounts,
  type OverviewFilters,
} from '@modules/dashboard/dashboard.overview.js';
import { prisma } from '@shared/database/prisma.js';

export type TrendMonth = {
  month: MonthKey;
  income: number;
  expense: number;
  // Saldo no último dia do mês (no mês atual, hoje); null depois de hoje
  balance: number | null;
};

export type TrendCategory = { id: string; name: string; color: string };

export type TrendExpense = { month: MonthKey; categoryId: string; amount: number };

export type DashboardTrends = {
  month: MonthKey;
  today: IsoDate;
  months: TrendMonth[];
  categories: TrendCategory[];
  expenses: TrendExpense[];
};

// 12 meses até o atual; o mês da tela fica marcado no lugar dele
const PREVIOUS_MONTHS = 11;

// Despesas por categoria principal e mês da janela; subcategoria soma na categoria dela
async function expensesByCategory(
  userId: string,
  end: MonthKey,
  accountIds: string[] | null,
): Promise<{ categories: TrendCategory[]; expenses: TrendExpense[] }> {
  const [groups, categories] = await Promise.all([
    prisma.transaction.groupBy({
      by: ['categoryId', 'date'],
      where: {
        userId,
        type: 'EXPENSE',
        ...(accountIds ? { accountId: { in: accountIds } } : {}),
        date: {
          gte: toDbDate(monthKeyToDate(shiftMonthKey(end, -PREVIOUS_MONTHS))),
          lte: toDbDate(monthEnd(monthKeyToDate(end))),
        },
      },
      _sum: { amount: true },
    }),
    prisma.category.findMany({
      where: { userId, type: 'EXPENSE' },
      select: { id: true, parentId: true, name: true, color: true },
    }),
  ]);

  const byId = new Map(categories.map((category) => [category.id, category]));
  const totals = new Map<string, TrendExpense>();
  for (const { categoryId, date, _sum } of groups) {
    const category = categoryId ? byId.get(categoryId) : undefined;
    if (!category) continue;
    const mainId = category.parentId ?? category.id;
    const key = toMonthKey(fromDbDate(date));
    const id = `${key}:${mainId}`;
    const total = totals.get(id) ?? { month: key, categoryId: mainId, amount: 0 };
    total.amount -= _sum.amount ?? 0;
    totals.set(id, total);
  }

  const expenses = [...totals.values()].filter((expense) => expense.amount !== 0);
  const usedIds = new Set(expenses.map((expense) => expense.categoryId));
  return {
    categories: categories
      .filter((category) => usedIds.has(category.id))
      .map(({ id, name, color }) => ({ id, name, color })),
    expenses,
  };
}

export async function getDashboardTrends(
  userId: string,
  { month, accounts }: OverviewFilters,
  day: IsoDate = today(),
): Promise<DashboardTrends> {
  const { accountIds, filtered, initialBalance } = await resolveOverviewAccounts(userId, accounts);
  const flowAccounts = filtered ? accountIds : null;
  // A janela só sai do mês atual para incluir um mês escolhido fora dela
  const end = monthWindowEnd(month, toMonthKey(day), PREVIOUS_MONTHS + 1);
  const keys = Array.from({ length: PREVIOUS_MONTHS + 1 }, (_, index) =>
    shiftMonthKey(end, index - PREVIOUS_MONTHS),
  );

  // Mês que termina depois de hoje corta em hoje; mês que começa depois de hoje não tem saldo
  const balanceDates = keys.map((key) => {
    const start = monthKeyToDate(key);
    if (start > day) return null;
    const last = monthEnd(start);
    return last < day ? last : day;
  });

  const [flows, balances, byCategory] = await Promise.all([
    monthlyFlows(userId, end, flowAccounts, PREVIOUS_MONTHS),
    Promise.all(
      balanceDates.map((date) =>
        date ? balanceAt(userId, accountIds, initialBalance, date) : Promise.resolve(null),
      ),
    ),
    expensesByCategory(userId, end, flowAccounts),
  ]);

  return {
    month,
    today: day,
    months: keys.map((key, index) => {
      const { income, expense } = flows.get(key)!;
      return { month: key, income, expense, balance: balances[index] ?? null };
    }),
    ...byCategory,
  };
}
