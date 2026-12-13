import {
  addDays,
  fromDbDate,
  monthEnd,
  monthKeyToDate,
  toDbDate,
  today,
  type IsoDate,
  type MonthKey,
} from '@repo/shared';

import {
  resolveOverviewAccounts,
  type OverviewFilters,
} from '@modules/dashboard/dashboard.overview.js';
import { prisma } from '@shared/database/prisma.js';

// Despesa do dia, positiva; 0 sem despesa
export type DailyAmount = { date: IsoDate; amount: number };

export type DailyPeak = { date: IsoDate; amount: number; description: string };

export type DashboardDaily = {
  month: MonthKey;
  today: IsoDate;
  // Todos os dias do mês, em ordem, inclusive os depois de hoje
  days: DailyAmount[];
  // Dia até hoje com a maior despesa; null sem despesa até hoje
  peak: DailyPeak | null;
};

export async function getDashboardDaily(
  userId: string,
  { month, accounts }: OverviewFilters,
  day: IsoDate = today(),
): Promise<DashboardDaily> {
  const { accountIds, filtered } = await resolveOverviewAccounts(userId, accounts);
  // Sem filtro, as contas arquivadas entram, como na faixa e no extrato
  const accountWhere = filtered ? { accountId: { in: accountIds } } : {};
  const first = monthKeyToDate(month);
  const last = monthEnd(first);

  const groups = await prisma.transaction.groupBy({
    by: ['date'],
    where: {
      userId,
      type: 'EXPENSE',
      ...accountWhere,
      date: { gte: toDbDate(first), lte: toDbDate(last) },
    },
    _sum: { amount: true },
  });
  const totals = new Map(groups.map(({ date, _sum }) => [fromDbDate(date), -(_sum.amount ?? 0)]));

  const days: DailyAmount[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    days.push({ date, amount: totals.get(date) ?? 0 });
  }

  // Empate fica com o dia mais cedo: só troca quando o valor é maior
  let top: DailyAmount | null = null;
  for (const item of days) {
    if (item.date > day) break;
    if (item.amount > 0 && (!top || item.amount > top.amount)) top = item;
  }

  let peak: DailyPeak | null = null;
  if (top) {
    const largest = await prisma.transaction.findFirstOrThrow({
      where: { userId, type: 'EXPENSE', ...accountWhere, date: toDbDate(top.date) },
      orderBy: [{ amount: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      select: { description: true },
    });
    peak = { ...top, description: largest.description };
  }

  return { month, today: day, days, peak };
}
