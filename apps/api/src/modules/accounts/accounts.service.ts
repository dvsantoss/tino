import type { Account as AccountRecord } from '@repo/database';
import { ACCOUNT_MESSAGES, type AccountType, type IsoDate } from '@repo/shared';

import { getAccountBalances, type AccountBalances } from '@modules/accounts/accounts.balances.js';
import type { CreateAccountInput, UpdateAccountInput } from '@modules/accounts/accounts.schema.js';
import { prisma } from '@shared/database/prisma.js';
import { ConflictError, NotFoundError } from '@shared/errors/http-error.js';

export type AccountResponse = {
  id: string;
  name: string;
  type: AccountType;
  initialBalance: number;
  archived: boolean;
  balance: number;
  balanceHistory: number[];
  lastTransactionDate: IsoDate | null;
};

export async function listAccounts(userId: string): Promise<AccountResponse[]> {
  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });

  const balances = await getAccountBalances(userId, accounts);

  return accounts.map((account) => toAccountResponse(account, balances.get(account.id)!));
}

export async function createAccount(
  userId: string,
  input: CreateAccountInput,
): Promise<AccountResponse> {
  await ensureNameAvailable(userId, input.name);

  const account = await prisma.account.create({ data: { userId, ...input } });

  // Conta nova não tem transações: o saldo é o inicial, sem consulta
  return toAccountResponse(account, {
    balance: account.initialBalance,
    balanceHistory: Array<number>(7).fill(account.initialBalance),
    lastTransactionDate: null,
  });
}

export async function updateAccount(
  userId: string,
  id: string,
  { archived, ...input }: UpdateAccountInput,
): Promise<AccountResponse> {
  const current = await findOwnedAccount(userId, id);
  if (input.name !== undefined) await ensureNameAvailable(userId, input.name, id);

  const account = await prisma.account.update({
    where: { id },
    data: { ...input, archivedAt: nextArchivedAt(current.archivedAt, archived) },
  });

  const balances = await getAccountBalances(userId, [account]);

  return toAccountResponse(account, balances.get(account.id)!);
}

export async function deleteAccount(userId: string, id: string): Promise<void> {
  await findOwnedAccount(userId, id);

  const transactions = await prisma.transaction.count({ where: { accountId: id } });
  if (transactions > 0) throw new ConflictError(ACCOUNT_MESSAGES.hasTransactions);

  await prisma.account.delete({ where: { id } });
}

async function findOwnedAccount(userId: string, id: string): Promise<AccountRecord> {
  const account = await prisma.account.findFirst({ where: { id, userId } });
  if (!account) throw new NotFoundError(ACCOUNT_MESSAGES.notFound);

  return account;
}

// Compara sem diferenciar maiúsculas, entre ativas e arquivadas
async function ensureNameAvailable(userId: string, name: string, exceptId?: string) {
  const taken = await prisma.account.findFirst({
    where: {
      userId,
      name: { equals: name, mode: 'insensitive' },
      ...(exceptId && { id: { not: exceptId } }),
    },
    select: { id: true },
  });

  if (taken) throw new ConflictError(ACCOUNT_MESSAGES.nameTaken);
}

// Arquivar de novo mantém a data original
function nextArchivedAt(current: Date | null, archived: boolean | undefined): Date | null {
  if (archived === undefined) return current;
  if (!archived) return null;
  return current ?? new Date();
}

function toAccountResponse(account: AccountRecord, balances: AccountBalances): AccountResponse {
  return {
    id: account.id,
    name: account.name,
    type: account.type,
    initialBalance: account.initialBalance,
    archived: account.archivedAt !== null,
    ...balances,
  };
}
