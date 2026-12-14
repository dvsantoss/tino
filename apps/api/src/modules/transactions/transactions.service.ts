import type { Prisma, Transaction as TransactionRecord } from '@repo/database';
import {
  ENTRY_TYPES,
  fromDbDate,
  toDbDate,
  TRANSACTION_MESSAGES,
  TRANSACTIONS_PAGE_SIZE,
  type EntryType,
  type IsoDate,
  type TransactionType,
} from '@repo/shared';

import { findActiveAccount } from '@modules/transactions/transactions.accounts.js';
import { buildStatementWhere } from '@modules/transactions/transactions.filters.js';
import {
  getCategoryHistory,
  type CategoryHistory,
} from '@modules/transactions/transactions.history.js';
import {
  replaceTransactionTags,
  resolveTags,
  TAGS_INCLUDE,
  toTagRefs,
  type TagRef,
} from '@modules/transactions/transactions.tags.js';
import type {
  CreateEntryInput,
  CreateTransactionInput,
  ListTransactionsInput,
  StatementFiltersInput,
  UpdateEntryInput,
  UpdateTransactionInput,
} from '@modules/transactions/transactions.schema.js';
import {
  createTransfer,
  deleteTransfer,
  getTransfer,
  updateTransfer,
  type TransferDetail,
  type TransferResponse,
} from '@modules/transactions/transactions.transfers.js';
import { prisma } from '@shared/database/prisma.js';
import { NotFoundError, ValidationError } from '@shared/errors/http-error.js';
import { pageQuery, toPage, type Page } from '@shared/pagination/pagination.js';

export type EntryResponse = {
  id: string;
  type: EntryType;
  // Com sinal, como no banco: despesa < 0, receita > 0
  amount: number;
  date: IsoDate;
  description: string;
  accountId: string;
  categoryId: string;
  tags: TagRef[];
};

export type TransactionResponse = EntryResponse | TransferResponse;

export async function createTransaction(
  userId: string,
  input: CreateTransactionInput,
): Promise<TransactionResponse> {
  return input.type === 'TRANSFER' ? createTransfer(userId, input) : createEntry(userId, input);
}

async function createEntry(
  userId: string,
  { type, amount, date, description, accountId, categoryId, tags }: CreateEntryInput,
): Promise<EntryResponse> {
  await findActiveAccount(userId, accountId);
  const category = await findCategoryOfType(userId, categoryId, type);

  // A transação e as tags gravam juntas ou nada grava
  return prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.create({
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
    const tagRefs = await resolveTags(tx, userId, tags);
    await replaceTransactionTags(tx, [transaction.id], tagRefs);

    return toEntryResponse(transaction, type, categoryId, tagRefs);
  });
}

export type EntryDetail = {
  id: string;
  type: EntryType;
  // Com sinal, como no banco: despesa < 0, receita > 0
  amount: number;
  date: IsoDate;
  description: string;
  note: string | null;
  account: { id: string; name: string; archived: boolean };
  category: { id: string; label: string; color: string };
  tags: TagRef[];
  categoryHistory: CategoryHistory;
};

export type TransactionDetail = EntryDetail | TransferDetail;

// Receita ou despesa vira o detalhe com categoria; uma ponta de transferência, o das duas pontas
async function isTransfer(userId: string, id: string): Promise<boolean> {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    select: { type: true },
  });
  if (!transaction) throw new NotFoundError(TRANSACTION_MESSAGES.transactionNotFound);
  return transaction.type === 'TRANSFER';
}

async function findEntry(userId: string, id: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId, type: { in: [...ENTRY_TYPES] } },
    include: {
      account: { select: { id: true, name: true, archivedAt: true } },
      category: {
        select: { id: true, name: true, color: true, parent: { select: { name: true } } },
      },
      ...TAGS_INCLUDE,
    },
  });
  if (!transaction?.category) throw new NotFoundError(TRANSACTION_MESSAGES.transactionNotFound);
  return { ...transaction, type: transaction.type as EntryType, category: transaction.category };
}

export async function getTransaction(userId: string, id: string): Promise<TransactionDetail> {
  return (await isTransfer(userId, id)) ? getTransfer(userId, id) : getEntry(userId, id);
}

async function getEntry(userId: string, id: string): Promise<EntryDetail> {
  const transaction = await findEntry(userId, id);
  const date = fromDbDate(transaction.date);

  return {
    id: transaction.id,
    type: transaction.type,
    amount: transaction.amount,
    date,
    description: transaction.description,
    note: transaction.note,
    account: {
      id: transaction.account.id,
      name: transaction.account.name,
      archived: transaction.account.archivedAt !== null,
    },
    category: {
      id: transaction.category.id,
      label: categoryLabel(transaction.category),
      color: transaction.category.color,
    },
    tags: toTagRefs(transaction.tags),
    categoryHistory: await getCategoryHistory(userId, {
      categoryId: transaction.category.id,
      type: transaction.type,
      date,
    }),
  };
}

export async function updateTransaction(
  userId: string,
  id: string,
  input: UpdateTransactionInput,
): Promise<TransactionDetail> {
  const transfer = await isTransfer(userId, id);
  // Virar transferência pede outra conta; deixar de ser, escolher a ponta que fica
  if (transfer !== (input.type === 'TRANSFER')) {
    throw new ValidationError(TRANSACTION_MESSAGES.typeChangeNotAllowed);
  }
  return input.type === 'TRANSFER'
    ? updateTransfer(userId, id, input)
    : updateEntry(userId, id, input);
}

async function updateEntry(
  userId: string,
  id: string,
  { type, amount, date, description, note, accountId, categoryId, tags }: UpdateEntryInput,
): Promise<EntryDetail> {
  const current = await findEntry(userId, id);
  // A conta arquivada que já era a dela continua; mover só para conta ativa
  if (accountId !== current.accountId) await findActiveAccount(userId, accountId);
  const category = await findCategoryOfType(userId, categoryId, type);

  await prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id },
      data: {
        accountId,
        categoryId,
        type,
        amount: type === 'EXPENSE' ? -amount : amount,
        date: toDbDate(date),
        description: description ?? category.label,
        note,
      },
    });
    // O formulário manda a lista inteira: ela substitui as tags atuais
    await replaceTransactionTags(tx, [id], await resolveTags(tx, userId, tags));
  });

  return getEntry(userId, id);
}

export async function deleteTransaction(userId: string, id: string): Promise<void> {
  if (await isTransfer(userId, id)) {
    await deleteTransfer(userId, id);
    return;
  }
  await findEntry(userId, id);
  await prisma.transaction.delete({ where: { id } });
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

  return { label: categoryLabel(category) };
}

// "Lazer" ou, na subcategoria, "Lazer › Shows"
function categoryLabel(category: { name: string; parent: { name: string } | null }): string {
  return category.parent ? `${category.parent.name} › ${category.name}` : category.name;
}

function toEntryResponse(
  transaction: TransactionRecord,
  type: EntryType,
  categoryId: string,
  tags: TagRef[],
): EntryResponse {
  return {
    id: transaction.id,
    type,
    amount: transaction.amount,
    date: fromDbDate(transaction.date),
    description: transaction.description,
    accountId: transaction.accountId,
    categoryId,
    tags,
  };
}

type AccountRef = { id: string; name: string };

export type TransactionListItem = {
  id: string;
  type: TransactionType;
  // Com sinal na receita e na despesa; na transferência, o valor transferido, positivo
  amount: number;
  date: IsoDate;
  description: string;
  note: string | null;
  // Só a transferência vem sem categoria
  category: { label: string; color: string } | null;
  // Na transferência, a conta de origem
  account: AccountRef;
  toAccount: AccountRef | null;
  tags: TagRef[];
};

export type TransactionsSummary = {
  // Centavos positivos
  income: number;
  expense: number;
  incomeCount: number;
  expenseCount: number;
  transferCount: number;
  // Receitas − despesas do dia; null no dia só com transferências
  days: { date: IsoDate; total: number | null }[];
};

// O id desempata linhas gravadas no mesmo instante, para a ordem não variar entre páginas
const LIST_ORDER = [
  { date: 'desc' as const },
  { createdAt: 'desc' as const },
  { id: 'desc' as const },
];

export async function listTransactions(
  userId: string,
  { offset, ...filters }: ListTransactionsInput,
): Promise<Page<TransactionListItem>> {
  const items = await findStatementItems(
    userId,
    await buildStatementWhere(userId, filters),
    pageQuery(offset, TRANSACTIONS_PAGE_SIZE),
  );

  return toPage(items, offset, TRANSACTIONS_PAGE_SIZE);
}

// Linhas do extrato na ordem dele, com a conta de destino de cada transferência
export async function findStatementItems(
  userId: string,
  where: Prisma.TransactionWhereInput,
  { skip, take }: { skip?: number; take: number },
): Promise<TransactionListItem[]> {
  const rows = await prisma.transaction.findMany({
    where,
    orderBy: LIST_ORDER,
    skip,
    take,
    include: {
      account: { select: { id: true, name: true } },
      category: { select: { name: true, color: true, parent: { select: { name: true } } } },
      ...TAGS_INCLUDE,
    },
  });

  const destinations = await findTransferDestinations(userId, rows);

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    amount: row.type === 'TRANSFER' ? -row.amount : row.amount,
    date: fromDbDate(row.date),
    description: row.description,
    note: row.note,
    category: row.category
      ? { label: categoryLabel(row.category), color: row.category.color }
      : null,
    account: row.account,
    toAccount: row.transferId ? (destinations.get(row.transferId) ?? null) : null,
    tags: toTagRefs(row.tags),
  }));
}

// Conta de destino de cada transferência da página, pela ponta de entrada
async function findTransferDestinations(
  userId: string,
  rows: { transferId: string | null }[],
): Promise<Map<string, AccountRef>> {
  const transferIds = rows.flatMap((row) => (row.transferId ? [row.transferId] : []));
  if (transferIds.length === 0) return new Map();

  const incoming = await prisma.transaction.findMany({
    where: { userId, transferId: { in: transferIds }, amount: { gt: 0 } },
    select: { transferId: true, account: { select: { id: true, name: true } } },
  });

  return new Map(
    incoming.flatMap(({ transferId, account }) => (transferId ? [[transferId, account]] : [])),
  );
}

export async function summarizeTransactions(
  userId: string,
  filters: StatementFiltersInput,
): Promise<TransactionsSummary> {
  // O where já deixa só a ponta de saída da transferência: o grupo TRANSFER é a contagem
  const groups = await prisma.transaction.groupBy({
    by: ['date', 'type'],
    where: await buildStatementWhere(userId, filters),
    _sum: { amount: true },
    _count: { _all: true },
  });

  const summary: TransactionsSummary = {
    income: 0,
    expense: 0,
    incomeCount: 0,
    expenseCount: 0,
    transferCount: 0,
    days: [],
  };
  const totals = new Map<IsoDate, number | null>();

  for (const { date, type, _sum, _count } of groups) {
    const day = fromDbDate(date);
    if (!totals.has(day)) totals.set(day, null);
    if (type === 'TRANSFER') {
      summary.transferCount += _count._all;
      continue;
    }

    const amount = _sum.amount ?? 0;
    totals.set(day, (totals.get(day) ?? 0) + amount);
    if (type === 'INCOME') {
      summary.income += amount;
      summary.incomeCount += _count._all;
    } else {
      summary.expense -= amount;
      summary.expenseCount += _count._all;
    }
  }

  summary.days = [...totals]
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  return summary;
}
