import { toDbDate, today, type AccountType, type IsoDate, type MonthKey } from '@repo/shared';

import {
  overviewEndDate,
  resolveOverviewAccounts,
  type OverviewFilters,
} from '@modules/dashboard/dashboard.overview.js';
import { prisma } from '@shared/database/prisma.js';

// Centavos, com sinal: o cartão com fatura fica negativo
export type AccountBalance = { id: string; name: string; type: AccountType; balance: number };

export type DashboardAccounts = { month: MonthKey; endDate: IsoDate; accounts: AccountBalance[] };

// Saldo de cada conta ativa na mesma data do saldo total: a soma é o saldo total
export async function getDashboardAccounts(
  userId: string,
  { month, accounts }: OverviewFilters,
  day: IsoDate = today(),
): Promise<DashboardAccounts> {
  const resolved = await resolveOverviewAccounts(userId, accounts);
  const endDate = overviewEndDate(month, day);
  if (resolved.accountIds.length === 0) return { month, endDate, accounts: [] };

  const sums = await prisma.transaction.groupBy({
    by: ['accountId'],
    where: { userId, accountId: { in: resolved.accountIds }, date: { lte: toDbDate(endDate) } },
    _sum: { amount: true },
  });
  const sumOf = new Map(sums.map(({ accountId, _sum }) => [accountId, _sum.amount ?? 0]));

  return {
    month,
    endDate,
    accounts: resolved.accounts.map(({ id, name, type, initialBalance }) => ({
      id,
      name,
      type,
      balance: initialBalance + (sumOf.get(id) ?? 0),
    })),
  };
}
