import { monthEnd, monthKeyToDate, toDbDate, type MonthKey } from '@repo/shared';

import {
  resolveOverviewAccounts,
  type OverviewFilters,
} from '@modules/dashboard/dashboard.overview.js';
import { prisma } from '@shared/database/prisma.js';

// Valor em centavos, sempre positivo
export type FlowItem = { id: string; name: string; color: string; amount: number };

export type DashboardFlow = {
  month: MonthKey;
  // Receitas por categoria principal
  income: FlowItem[];
  // Despesas por categoria principal
  expenses: FlowItem[];
  // Despesas por subcategoria; a lançada direto na principal fica no item da principal
  subcategoryExpenses: FlowItem[];
};

type CategoryInfo = { id: string; name: string; color: string };

function addTo(
  totals: Map<string, FlowItem>,
  { id, name, color }: CategoryInfo,
  amount: number,
): void {
  const item = totals.get(id) ?? { id, name, color, amount: 0 };
  item.amount += amount;
  totals.set(id, item);
}

// Maior para o menor; empate por nome
function sorted(totals: Map<string, FlowItem>): FlowItem[] {
  return [...totals.values()]
    .filter((item) => item.amount !== 0)
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name, 'pt-BR'));
}

// O mês inteiro, inclusive depois de hoje, para bater com as células Receitas e Despesas
export async function getDashboardFlow(
  userId: string,
  { month, accounts }: OverviewFilters,
): Promise<DashboardFlow> {
  const { accountIds, filtered } = await resolveOverviewAccounts(userId, accounts);
  const first = monthKeyToDate(month);

  const [groups, categories] = await Promise.all([
    prisma.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId,
        type: { in: ['INCOME', 'EXPENSE'] },
        // Sem filtro, as contas arquivadas entram, como na faixa e no extrato
        ...(filtered ? { accountId: { in: accountIds } } : {}),
        date: { gte: toDbDate(first), lte: toDbDate(monthEnd(first)) },
      },
      _sum: { amount: true },
    }),
    prisma.category.findMany({
      where: { userId },
      select: { id: true, parentId: true, name: true, color: true, type: true },
    }),
  ]);

  const byId = new Map(categories.map((category) => [category.id, category]));
  const income = new Map<string, FlowItem>();
  const expenses = new Map<string, FlowItem>();
  const subcategories = new Map<string, FlowItem>();

  for (const { categoryId, _sum } of groups) {
    const category = categoryId ? byId.get(categoryId) : undefined;
    if (!category) continue;
    const main = category.parentId ? byId.get(category.parentId)! : category;
    const amount = _sum.amount ?? 0;
    if (main.type === 'INCOME') {
      addTo(income, main, amount);
    } else {
      addTo(expenses, main, -amount);
      addTo(subcategories, category, -amount);
    }
  }

  return {
    month,
    income: sorted(income),
    expenses: sorted(expenses),
    subcategoryExpenses: sorted(subcategories),
  };
}
