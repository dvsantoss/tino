import { monthKeyToDate, today, type IsoDate, type MonthKey } from '@repo/shared';

import {
  overviewEndDate,
  resolveOverviewAccounts,
  type OverviewFilters,
} from '@modules/dashboard/dashboard.overview.js';
import { buildStatementWhere } from '@modules/transactions/transactions.filters.js';
import {
  findStatementItems,
  type TransactionListItem,
} from '@modules/transactions/transactions.service.js';

export const RECENT_TRANSACTIONS_LIMIT = 6;

export type DashboardRecent = { month: MonthKey; today: IsoDate; items: TransactionListItem[] };

// As últimas do mês até hoje, como no extrato: data futura é compromisso, não fica aqui
export async function getDashboardRecent(
  userId: string,
  { month, accounts }: OverviewFilters,
  day: IsoDate = today(),
): Promise<DashboardRecent> {
  const from = monthKeyToDate(month);
  const to = overviewEndDate(month, day);
  if (to < from) return { month, today: day, items: [] };

  // Sem filtro, nenhuma conta é imposta: as arquivadas entram, como no extrato
  const { accountIds, filtered } = await resolveOverviewAccounts(userId, accounts);
  const where = await buildStatementWhere(userId, {
    from,
    to,
    accounts: filtered ? accountIds : undefined,
    q: undefined,
    categories: undefined,
    tags: undefined,
    types: undefined,
  });

  return {
    month,
    today: day,
    items: await findStatementItems(userId, where, { take: RECENT_TRANSACTIONS_LIMIT }),
  };
}
