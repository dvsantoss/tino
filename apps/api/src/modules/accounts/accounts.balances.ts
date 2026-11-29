import type { Account as AccountRecord } from '@repo/database';
import { addMonths, fromDbDate, monthEnd, toDbDate, today, type IsoDate } from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';

export type AccountBalances = {
  balance: number;
  balanceHistory: number[];
  lastTransactionDate: IsoDate | null;
};

const HISTORY_MONTHS = 6;

// Datas do mini-gráfico: o último dia de cada um dos 6 meses anteriores, e o dia
export function balanceHistoryDates(day: IsoDate): IsoDate[] {
  const dates = Array.from({ length: HISTORY_MONTHS }, (_, index) =>
    monthEnd(addMonths(day, index - HISTORY_MONTHS)),
  );
  return [...dates, day];
}

// Saldo inicial + soma das transações do usuário até cada data; conta sem transação soma 0
export async function getAccountBalances(
  userId: string,
  accounts: Pick<AccountRecord, 'id' | 'initialBalance'>[],
  day: IsoDate = today(),
): Promise<Map<string, AccountBalances>> {
  const result = new Map<string, AccountBalances>();
  if (accounts.length === 0) return result;

  const accountIds = accounts.map((account) => account.id);
  const dates = balanceHistoryDates(day);

  const groups = await Promise.all(
    dates.map((date) =>
      prisma.transaction.groupBy({
        by: ['accountId'],
        where: { userId, accountId: { in: accountIds }, date: { lte: toDbDate(date) } },
        _sum: { amount: true },
        _max: { date: true },
      }),
    ),
  );

  for (const account of accounts) {
    const balanceHistory = groups.map((group) => {
      const found = group.find((item) => item.accountId === account.id);
      return account.initialBalance + (found?._sum.amount ?? 0);
    });
    const lastDate = groups.at(-1)?.find((item) => item.accountId === account.id)?._max.date;

    result.set(account.id, {
      balance: balanceHistory.at(-1)!,
      balanceHistory,
      lastTransactionDate: lastDate ? fromDbDate(lastDate) : null,
    });
  }

  return result;
}
