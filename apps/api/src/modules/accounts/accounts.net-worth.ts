import { addMonths, monthEnd, toDbDate, today, type IsoDate } from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';

export type NetWorthPoint = {
  date: IsoDate;
  amount: number;
};

const PREVIOUS_MONTHS = 11;

// Datas do gráfico: o último dia de cada um dos 11 meses anteriores, e o dia
export function netWorthHistoryDates(day: IsoDate): IsoDate[] {
  const dates = Array.from({ length: PREVIOUS_MONTHS }, (_, index) =>
    monthEnd(addMonths(day, index - PREVIOUS_MONTHS)),
  );
  return [...dates, day];
}

// Patrimônio = soma, com sinal, dos saldos (inicial + transações até a data) das contas ativas
export async function getNetWorthHistory(
  userId: string,
  day: IsoDate = today(),
): Promise<NetWorthPoint[]> {
  const dates = netWorthHistoryDates(day);

  const [initial, sums] = await Promise.all([
    prisma.account.aggregate({
      where: { userId, archivedAt: null },
      _sum: { initialBalance: true },
    }),
    Promise.all(
      dates.map((date) =>
        prisma.transaction.aggregate({
          where: { userId, account: { archivedAt: null }, date: { lte: toDbDate(date) } },
          _sum: { amount: true },
        }),
      ),
    ),
  ]);

  const initialBalance = initial._sum.initialBalance ?? 0;

  return dates.map((date, index) => ({
    date,
    amount: initialBalance + (sums[index]?._sum.amount ?? 0),
  }));
}
