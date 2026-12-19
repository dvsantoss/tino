import { foldText, fromDbDate, toDbDate, type IsoDate } from '@repo/shared';

import type { DuplicateRowInput } from '@modules/imports/imports.schema.js';
import { prisma } from '@shared/database/prisma.js';

// Mesma data, mesmo valor com sinal e a mesma descrição sem acento, maiúscula ou espaços extras
export function duplicateKey(row: { date: IsoDate; amount: number; description: string }): string {
  return `${row.date}|${row.amount}|${foldText(row.description)}`;
}

// Índices das linhas iguais a uma transação já gravada na conta; as pontas de transferência contam
export async function findExistingDuplicates(
  userId: string,
  accountId: string,
  rows: DuplicateRowInput[],
): Promise<number[]> {
  if (rows.length === 0) return [];
  const dates = rows.map((row) => row.date).sort();

  const existing = await prisma.transaction.findMany({
    where: {
      userId,
      accountId,
      date: { gte: toDbDate(dates[0]!), lte: toDbDate(dates.at(-1)!) },
    },
    select: { date: true, amount: true, description: true },
  });
  const keys = new Set(
    existing.map((transaction) =>
      duplicateKey({ ...transaction, date: fromDbDate(transaction.date) }),
    ),
  );

  return rows.flatMap((row, index) => (keys.has(duplicateKey(row)) ? [index] : []));
}
