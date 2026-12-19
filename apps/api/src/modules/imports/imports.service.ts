import {
  ENTRY_TYPES,
  fromDbDate,
  IMPORT_MESSAGES,
  MAX_INITIAL_BALANCE,
  toDbDate,
  today,
  TRANSACTION_MESSAGES,
  type EntryType,
  type IsoDate,
} from '@repo/shared';

import { getAccountBalances } from '@modules/accounts/accounts.balances.js';
import { findExistingDuplicates } from '@modules/imports/imports.duplicates.js';
import type {
  CheckDuplicatesInput,
  CreateImportInput,
  ImportRowInput,
} from '@modules/imports/imports.schema.js';
import { findActiveAccount } from '@modules/transactions/transactions.accounts.js';
import { resolveTags } from '@modules/transactions/transactions.tags.js';
import { prisma } from '@shared/database/prisma.js';
import { NotFoundError, ValidationError } from '@shared/errors/http-error.js';

export async function checkDuplicates(
  userId: string,
  { accountId, rows }: CheckDuplicatesInput,
): Promise<{ duplicates: number[] }> {
  await findActiveAccount(userId, accountId);
  return { duplicates: await findExistingDuplicates(userId, accountId, rows) };
}

export type ImportResult = {
  id: string;
  fileName: string;
  account: { id: string; name: string };
  transactionCount: number;
  income: number;
  // Sem sinal, como as saídas do resumo do extrato
  expense: number;
  balanceAdjustment: number;
  initialBalance: number;
  balance: number;
};

// O sinal decide o tipo: negativo é despesa, positivo é receita
function entryType(amount: number): EntryType {
  return amount < 0 ? 'EXPENSE' : 'INCOME';
}

// Categoria de outro usuário é 404; do tipo errado, 400 com o número da linha
async function checkCategories(userId: string, rows: ImportRowInput[]): Promise<void> {
  const ids = [...new Set(rows.map((row) => row.categoryId))];
  const categories = await prisma.category.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true, type: true },
  });
  const typeById = new Map(categories.map((category) => [category.id, category.type]));

  for (const row of rows) {
    const categoryType = typeById.get(row.categoryId);
    if (!categoryType) throw new NotFoundError(TRANSACTION_MESSAGES.categoryNotFound);
    const type = entryType(row.amount);
    if (categoryType !== type) {
      throw new ValidationError(
        IMPORT_MESSAGES.rowError(row.line, TRANSACTION_MESSAGES.categoryWrongType[type]),
      );
    }
  }
}

// Só as linhas até hoje: o saldo de hoje não as soma, e as futuras entram quando chegar o dia
export function balanceAdjustmentFor(rows: { date: IsoDate; amount: number }[], day: IsoDate) {
  const total = rows.filter((row) => row.date <= day).reduce((sum, row) => sum + row.amount, 0);
  return total === 0 ? 0 : -total;
}

export async function createImport(
  userId: string,
  { accountId, fileName, keepBalance, tags, rows }: CreateImportInput,
): Promise<ImportResult> {
  const account = await findActiveAccount(userId, accountId);
  await checkCategories(userId, rows);
  const balanceAdjustment = keepBalance ? balanceAdjustmentFor(rows, today()) : 0;

  // Lote, transações, tags e ajuste gravam juntos ou nada grava
  const { batchId, initialBalance } = await prisma.$transaction(async (tx) => {
    const batch = await tx.importBatch.create({
      data: { userId, accountId, fileName, transactionCount: rows.length, balanceAdjustment },
    });
    const created = await tx.transaction.createManyAndReturn({
      data: rows.map((row) => ({
        userId,
        accountId,
        categoryId: row.categoryId,
        type: entryType(row.amount),
        amount: row.amount,
        date: toDbDate(row.date),
        description: row.description,
        note: row.note,
        importBatchId: batch.id,
      })),
      select: { id: true },
    });

    const tagRefs = await resolveTags(tx, userId, tags);
    if (tagRefs.length > 0) {
      await tx.transactionTag.createMany({
        data: created.flatMap(({ id: transactionId }) =>
          tagRefs.map(({ id: tagId }) => ({ transactionId, tagId })),
        ),
      });
    }

    // Conferido depois do incremento: o erro desfaz tudo, e a conta continua editável
    const updated = await tx.account.update({
      where: { id: accountId },
      data: { initialBalance: { increment: balanceAdjustment } },
      select: { initialBalance: true },
    });
    if (Math.abs(updated.initialBalance) > MAX_INITIAL_BALANCE) {
      throw new ValidationError(IMPORT_MESSAGES.adjustmentTooLarge);
    }

    return { batchId: batch.id, initialBalance: updated.initialBalance };
  });

  const balances = await getAccountBalances(userId, [{ id: accountId, initialBalance }]);
  const income = rows.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.amount, 0);
  const expense = rows.filter((row) => row.amount < 0).reduce((sum, row) => sum - row.amount, 0);

  return {
    id: batchId,
    fileName,
    account,
    transactionCount: rows.length,
    income,
    expense,
    balanceAdjustment,
    initialBalance,
    balance: balances.get(accountId)?.balance ?? initialBalance,
  };
}

export type ImportBatchResponse = {
  id: string;
  fileName: string;
  account: { id: string; name: string };
  transactionCount: number;
  // As que ainda existem: o usuário pode ter excluído algumas à mão
  remainingCount: number;
  // Período das que ainda existem; null com o lote esvaziado
  firstDate: IsoDate | null;
  lastDate: IsoDate | null;
  createdAt: string;
};

export async function getImportBatch(userId: string, id: string): Promise<ImportBatchResponse> {
  const batch = await prisma.importBatch.findFirst({
    where: { id, userId },
    include: { account: { select: { id: true, name: true } } },
  });
  if (!batch) throw new NotFoundError(IMPORT_MESSAGES.batchNotFound);

  const stats = await prisma.transaction.aggregate({
    where: { userId, importBatchId: id, type: { in: [...ENTRY_TYPES] } },
    _count: { _all: true },
    _min: { date: true },
    _max: { date: true },
  });

  return {
    id: batch.id,
    fileName: batch.fileName,
    account: batch.account,
    transactionCount: batch.transactionCount,
    remainingCount: stats._count._all,
    firstDate: stats._min.date ? fromDbDate(stats._min.date) : null,
    lastDate: stats._max.date ? fromDbDate(stats._max.date) : null,
    createdAt: batch.createdAt.toISOString(),
  };
}

// Soma de volta o ajuste guardado, em vez de restaurar um valor fixo: vale mesmo se o saldo inicial mudou depois
export async function undoImport(
  userId: string,
  id: string,
): Promise<{ removedCount: number; initialBalance: number }> {
  return prisma.$transaction(async (tx) => {
    const batch = await tx.importBatch.findFirst({ where: { id, userId } });
    if (!batch) throw new NotFoundError(IMPORT_MESSAGES.batchNotFound);

    const { count } = await tx.transaction.deleteMany({ where: { userId, importBatchId: id } });
    const account = await tx.account.update({
      where: { id: batch.accountId },
      data: { initialBalance: { decrement: batch.balanceAdjustment } },
      select: { initialBalance: true },
    });
    await tx.importBatch.delete({ where: { id } });

    return { removedCount: count, initialBalance: account.initialBalance };
  });
}
