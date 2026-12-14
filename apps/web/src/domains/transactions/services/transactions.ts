import type { EntryType, IsoDate, TransactionType } from '@repo/shared';

import type { TagRef } from '@/domains/tags/services/tags';
import {
  toStatementQuery,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { api } from '@/shared/lib/api';

// A resposta do lançamento; na transferência, a ponta de saída com o valor positivo
export type Transaction =
  | {
      id: string;
      type: EntryType;
      // Centavos com sinal: despesa < 0, receita > 0
      amount: number;
      date: IsoDate;
      description: string;
      accountId: string;
      categoryId: string;
      tags: TagRef[];
    }
  | {
      id: string;
      type: 'TRANSFER';
      amount: number;
      date: IsoDate;
      description: string;
      accountId: string;
      toAccountId: string;
      tags: TagRef[];
    };

// Valor sempre positivo: a API aplica o sinal pelo tipo
export type EntryPayload = {
  type: EntryType;
  amount: number;
  date: IsoDate;
  description?: string;
  accountId: string;
  categoryId: string;
  // Nomes, sem o #: a API cria as que ainda não existem
  tags: string[];
};

// accountId é a origem
export type TransferPayload = {
  type: 'TRANSFER';
  amount: number;
  date: IsoDate;
  description?: string;
  accountId: string;
  toAccountId: string;
  tags: string[];
};

export type CreateTransactionPayload = EntryPayload | TransferPayload;

export async function createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
  const { data } = await api.post<Transaction>('/transactions', payload);
  return data;
}

// Os 6 meses da categoria principal, do mais antigo ao mês da transação
export type CategoryHistory = {
  name: string;
  color: string;
  // month é o dia 1; total em centavos sem sinal
  months: { month: IsoDate; total: number }[];
};

type DetailAccount = { id: string; name: string; archived: boolean };

export type EntryDetail = {
  id: string;
  type: EntryType;
  // Centavos com sinal: despesa < 0, receita > 0
  amount: number;
  date: IsoDate;
  description: string;
  note: string | null;
  account: DetailAccount;
  category: { id: string; label: string; color: string };
  tags: TagRef[];
  categoryHistory: CategoryHistory;
};

// As duas pontas: id da saída, valor transferido positivo, sem categoria
export type TransferDetail = {
  id: string;
  type: 'TRANSFER';
  amount: number;
  date: IsoDate;
  description: string;
  note: string | null;
  account: DetailAccount;
  toAccount: DetailAccount;
  tags: TagRef[];
};

export type TransactionDetail = EntryDetail | TransferDetail;

// O formulário inteiro, com o valor positivo: a API aplica o sinal pelo tipo
export type UpdateTransactionPayload = CreateTransactionPayload & { note: string | null };

export async function getTransaction(id: string): Promise<TransactionDetail> {
  const { data } = await api.get<TransactionDetail>(`/transactions/${id}`);
  return data;
}

export async function updateTransaction(
  id: string,
  payload: UpdateTransactionPayload,
): Promise<TransactionDetail> {
  const { data } = await api.put<TransactionDetail>(`/transactions/${id}`, payload);
  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${id}`);
}

type AccountRef = { id: string; name: string };

// Uma linha do extrato; a transferência vem numa linha só, com as duas contas
export type TransactionListItem = {
  id: string;
  type: TransactionType;
  // Centavos com sinal; na transferência, o valor transferido, positivo
  amount: number;
  date: IsoDate;
  description: string;
  note: string | null;
  // "Lazer" ou "Lazer › Shows"; null só na transferência
  category: { label: string; color: string } | null;
  // Na transferência, a conta de origem
  account: AccountRef;
  toAccount: AccountRef | null;
  // Em ordem alfabética
  tags: TagRef[];
};

export type TransactionPage = { items: TransactionListItem[]; nextOffset: number | null };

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

export async function listTransactions(
  filters: StatementFilters,
  offset: number,
): Promise<TransactionPage> {
  const { data } = await api.get<TransactionPage>('/transactions', {
    params: { ...toStatementQuery(filters), offset },
  });
  return data;
}

export async function getTransactionsSummary(
  filters: StatementFilters,
): Promise<TransactionsSummary> {
  const { data } = await api.get<TransactionsSummary>('/transactions/summary', {
    params: toStatementQuery(filters),
  });
  return data;
}
