import type { Transaction as TransactionRecord } from '@repo/database';
import {
  fromDbDate,
  toDbDate,
  TRANSACTION_MESSAGES,
  type EntryType,
  type IsoDate,
} from '@repo/shared';

import type { CreateTransactionInput } from '@modules/transactions/transactions.schema.js';
import { prisma } from '@shared/database/prisma.js';
import { NotFoundError, ValidationError } from '@shared/errors/http-error.js';

export type TransactionResponse = {
  id: string;
  type: EntryType;
  // Com sinal, como no banco: despesa < 0, receita > 0
  amount: number;
  date: IsoDate;
  description: string;
  accountId: string;
  categoryId: string;
};

export async function createTransaction(
  userId: string,
  { type, amount, date, description, accountId, categoryId }: CreateTransactionInput,
): Promise<TransactionResponse> {
  await findActiveAccount(userId, accountId);
  const category = await findCategoryOfType(userId, categoryId, type);

  const transaction = await prisma.transaction.create({
    data: {
      userId,
      accountId,
      categoryId,
      type,
      amount: type === 'EXPENSE' ? -amount : amount,
      date: toDbDate(date),
      description: description ?? category.label,
    },
  });

  return toTransactionResponse(transaction, type, categoryId);
}

async function findActiveAccount(userId: string, id: string): Promise<void> {
  const account = await prisma.account.findFirst({ where: { id, userId } });
  if (!account) throw new NotFoundError(TRANSACTION_MESSAGES.accountNotFound);
  if (account.archivedAt) throw new ValidationError(TRANSACTION_MESSAGES.accountArchived);
}

// Categoria ou subcategoria do usuário e do tipo; o rótulo é a descrição padrão ("Lazer › Shows")
async function findCategoryOfType(
  userId: string,
  id: string,
  type: EntryType,
): Promise<{ label: string }> {
  const category = await prisma.category.findFirst({
    where: { id, userId },
    include: { parent: { select: { name: true } } },
  });
  if (!category) throw new NotFoundError(TRANSACTION_MESSAGES.categoryNotFound);
  if (category.type !== type)
    throw new ValidationError(TRANSACTION_MESSAGES.categoryWrongType[type]);

  return { label: category.parent ? `${category.parent.name} › ${category.name}` : category.name };
}

function toTransactionResponse(
  transaction: TransactionRecord,
  type: EntryType,
  categoryId: string,
): TransactionResponse {
  return {
    id: transaction.id,
    type,
    amount: transaction.amount,
    date: fromDbDate(transaction.date),
    description: transaction.description,
    accountId: transaction.accountId,
    categoryId,
  };
}
