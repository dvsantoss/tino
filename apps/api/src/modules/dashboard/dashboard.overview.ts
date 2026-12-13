import {
  addDays,
  fromDbDate,
  monthEnd,
  monthKeyToDate,
  shiftMonthKey,
  toDbDate,
  today,
  toMonthKey,
  type AccountType,
  type IsoDate,
  type MonthKey,
} from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';

// Contas ausentes ou vazias = todas as contas
export type OverviewFilters = { month: MonthKey; accounts?: string[] };

export type MonthFlow = { month: MonthKey; income: number; expense: number };

export type DashboardOverview = {
  month: MonthKey;
  today: IsoDate;
  accountIds: string[];
  filtered: boolean;
  hasTransactions: boolean;
  balance: { start: number; end: number; endDate: IsoDate };
  income: number;
  expense: number;
  history: MonthFlow[];
};

const HISTORY_MONTHS = 6;

export type OverviewAccount = {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
};

export type OverviewAccounts = {
  accountIds: string[];
  filtered: boolean;
  initialBalance: number;
  // As contas resolvidas, na ordem de criação
  accounts: OverviewAccount[];
};

// Contas ativas do usuário; conta de outro usuário, arquivada ou inexistente fica de fora; se nada sobrar, valem todas
export async function resolveOverviewAccounts(
  userId: string,
  accounts: string[] | undefined,
): Promise<OverviewAccounts> {
  const active = await prisma.account.findMany({
    where: { userId, archivedAt: null },
    select: { id: true, name: true, type: true, initialBalance: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  const chosen = accounts ? active.filter((account) => accounts.includes(account.id)) : [];
  const filtered = chosen.length > 0;
  const included = filtered ? chosen : active;
  return {
    accountIds: included.map((account) => account.id),
    filtered,
    initialBalance: included.reduce((total, account) => total + account.initialBalance, 0),
    accounts: included,
  };
}

// Data do saldo do mês: hoje no mês corrente ou futuro (transação futura não entra), o último dia no passado
export function overviewEndDate(month: MonthKey, day: IsoDate): IsoDate {
  const last = monthEnd(monthKeyToDate(month));
  return last < day ? last : day;
}

// Saldo das contas na data: saldo inicial + todas as transações até o dia, inclusive transferências
export async function balanceAt(
  userId: string,
  accountIds: string[],
  initialBalance: number,
  date: IsoDate,
): Promise<number> {
  if (accountIds.length === 0) return 0;
  const sum = await prisma.transaction.aggregate({
    where: { userId, accountId: { in: accountIds }, date: { lte: toDbDate(date) } },
    _sum: { amount: true },
  });
  return initialBalance + (sum._sum.amount ?? 0);
}

// Receitas e despesas por mês, do mais antigo dos anteriores até o mês da tela.
// Sem filtro (accountIds null), entram as contas arquivadas, como no extrato
export async function monthlyFlows(
  userId: string,
  month: MonthKey,
  accountIds: string[] | null,
  previousMonths: number,
): Promise<Map<MonthKey, MonthFlow>> {
  const first = shiftMonthKey(month, -previousMonths);
  const groups = await prisma.transaction.groupBy({
    by: ['date', 'type'],
    where: {
      userId,
      type: { in: ['INCOME', 'EXPENSE'] },
      ...(accountIds ? { accountId: { in: accountIds } } : {}),
      date: {
        gte: toDbDate(monthKeyToDate(first)),
        lte: toDbDate(monthEnd(monthKeyToDate(month))),
      },
    },
    _sum: { amount: true },
  });

  const flows = new Map<MonthKey, MonthFlow>();
  for (let offset = -previousMonths; offset <= 0; offset++) {
    const key = shiftMonthKey(month, offset);
    flows.set(key, { month: key, income: 0, expense: 0 });
  }
  for (const { date, type, _sum } of groups) {
    const flow = flows.get(toMonthKey(fromDbDate(date)))!;
    const amount = _sum.amount ?? 0;
    if (type === 'INCOME') flow.income += amount;
    else flow.expense -= amount;
  }
  return flows;
}

export async function getDashboardOverview(
  userId: string,
  { month, accounts }: OverviewFilters,
  day: IsoDate = today(),
): Promise<DashboardOverview> {
  const { accountIds, filtered, initialBalance } = await resolveOverviewAccounts(userId, accounts);

  const start = monthKeyToDate(month);
  const endDate = overviewEndDate(month, day);

  const [startBalance, endBalance, flows, anyTransaction] = await Promise.all([
    balanceAt(userId, accountIds, initialBalance, addDays(start, -1)),
    balanceAt(userId, accountIds, initialBalance, endDate),
    monthlyFlows(userId, month, filtered ? accountIds : null, HISTORY_MONTHS),
    prisma.transaction.findFirst({ where: { userId }, select: { id: true } }),
  ]);

  const current = flows.get(month)!;
  flows.delete(month);

  return {
    month,
    today: day,
    accountIds,
    filtered,
    hasTransactions: anyTransaction !== null,
    balance: { start: startBalance, end: endBalance, endDate },
    income: current.income,
    expense: current.expense,
    history: [...flows.values()],
  };
}
