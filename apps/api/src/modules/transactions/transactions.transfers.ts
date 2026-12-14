import {
  fromDbDate,
  toDbDate,
  TRANSACTION_MESSAGES,
  transferDescription,
  type IsoDate,
} from '@repo/shared';

import { findActiveAccount } from '@modules/transactions/transactions.accounts.js';
import type {
  CreateTransferInput,
  UpdateTransferInput,
} from '@modules/transactions/transactions.schema.js';
import {
  replaceTransactionTags,
  resolveTags,
  TAGS_INCLUDE,
  toTagRefs,
  type TagRef,
} from '@modules/transactions/transactions.tags.js';
import { prisma } from '@shared/database/prisma.js';
import { NotFoundError } from '@shared/errors/http-error.js';

export type TransferResponse = {
  // A ponta de saída, a mesma da linha do extrato
  id: string;
  type: 'TRANSFER';
  // O valor transferido, positivo
  amount: number;
  date: IsoDate;
  description: string;
  accountId: string;
  toAccountId: string;
  tags: TagRef[];
};

type AccountSummary = { id: string; name: string; archived: boolean };

export type TransferDetail = {
  id: string;
  type: 'TRANSFER';
  amount: number;
  date: IsoDate;
  description: string;
  note: string | null;
  // Origem e destino
  account: AccountSummary;
  toAccount: AccountSummary;
  tags: TagRef[];
};

const LEG_INCLUDE = {
  account: { select: { id: true, name: true, archivedAt: true } },
  ...TAGS_INCLUDE,
} as const;

// As duas pontas pelo id de qualquer uma; dado quebrado (sem uma saída e uma entrada) é 404
async function findTransferLegs(userId: string, id: string) {
  const leg = await prisma.transaction.findFirst({
    where: { id, userId, type: 'TRANSFER' },
    select: { transferId: true },
  });
  if (!leg?.transferId) throw new NotFoundError(TRANSACTION_MESSAGES.transactionNotFound);

  const legs = await prisma.transaction.findMany({
    where: { userId, type: 'TRANSFER', transferId: leg.transferId },
    include: LEG_INCLUDE,
  });
  const outgoing = legs.filter((item) => item.amount < 0);
  const incoming = legs.filter((item) => item.amount > 0);
  if (legs.length !== 2 || outgoing.length !== 1 || incoming.length !== 1) {
    throw new NotFoundError(TRANSACTION_MESSAGES.transactionNotFound);
  }

  return { transferId: leg.transferId, outgoing: outgoing[0]!, incoming: incoming[0]! };
}

export async function createTransfer(
  userId: string,
  { amount, date, description, accountId, toAccountId, tags }: CreateTransferInput,
): Promise<TransferResponse> {
  await findActiveAccount(userId, accountId);
  const destination = await findActiveAccount(userId, toAccountId);

  const base = {
    userId,
    type: 'TRANSFER' as const,
    date: toDbDate(date),
    description: description ?? transferDescription(destination.name),
    transferId: crypto.randomUUID(),
  };
  // As duas pontas e as tags delas gravam juntas ou nada grava
  const { outgoing, tagRefs } = await prisma.$transaction(async (tx) => {
    const legs = await tx.transaction.createManyAndReturn({
      data: [
        { ...base, accountId, amount: -amount },
        { ...base, accountId: toAccountId, amount },
      ],
    });
    const tagRefs = await resolveTags(tx, userId, tags);
    await replaceTransactionTags(
      tx,
      legs.map((leg) => leg.id),
      tagRefs,
    );
    return { outgoing: legs.find((leg) => leg.amount < 0)!, tagRefs };
  });

  return {
    id: outgoing.id,
    type: 'TRANSFER',
    amount,
    date,
    description: outgoing.description,
    accountId,
    toAccountId,
    tags: tagRefs,
  };
}

export async function getTransfer(userId: string, id: string): Promise<TransferDetail> {
  const { outgoing, incoming } = await findTransferLegs(userId, id);

  return {
    id: outgoing.id,
    type: 'TRANSFER',
    amount: incoming.amount,
    date: fromDbDate(outgoing.date),
    description: outgoing.description,
    note: outgoing.note,
    account: toAccountSummary(outgoing.account),
    toAccount: toAccountSummary(incoming.account),
    // As pontas têm as mesmas tags: vale a da saída
    tags: toTagRefs(outgoing.tags),
  };
}

export async function updateTransfer(
  userId: string,
  id: string,
  { amount, date, description, note, accountId, toAccountId, tags }: UpdateTransferInput,
): Promise<TransferDetail> {
  const { outgoing, incoming } = await findTransferLegs(userId, id);
  // A conta arquivada que já era a da ponta continua; trocar só para conta ativa
  if (accountId !== outgoing.accountId) await findActiveAccount(userId, accountId);
  const destination =
    toAccountId === incoming.accountId
      ? incoming.account
      : await findActiveAccount(userId, toAccountId);

  const shared = {
    date: toDbDate(date),
    description: description ?? transferDescription(destination.name),
    note,
  };
  // Instruções diferentes: a transação do banco garante que as pontas mudam juntas
  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id: outgoing.id },
      data: { ...shared, accountId, amount: -amount },
    });
    await tx.transaction.update({
      where: { id: incoming.id },
      data: { ...shared, accountId: toAccountId, amount },
    });
    await replaceTransactionTags(
      tx,
      [outgoing.id, incoming.id],
      await resolveTags(tx, userId, tags),
    );
  });

  return getTransfer(userId, outgoing.id);
}

export async function deleteTransfer(userId: string, id: string): Promise<void> {
  const { transferId } = await findTransferLegs(userId, id);
  // Um DELETE só apaga as duas pontas
  await prisma.transaction.deleteMany({ where: { userId, transferId } });
}

function toAccountSummary(account: {
  id: string;
  name: string;
  archivedAt: Date | null;
}): AccountSummary {
  return { id: account.id, name: account.name, archived: account.archivedAt !== null };
}
