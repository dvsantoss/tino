import type { EntryType, IsoDate, TransactionType } from '@repo/shared';

import {
  toStatementQuery,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { api } from '@/shared/lib/api';

export type Transaction = {
  id: string;
  type: EntryType;
  // Centavos com sinal: despesa < 0, receita > 0
  amount: number;
  date: IsoDate;
  description: string;
  accountId: string;
  categoryId: string;
};

// Valor sempre positivo: a API aplica o sinal pelo tipo
export type CreateTransactionPayload = {
  type: EntryType;
  amount: number;
  date: IsoDate;
  description?: string;
  accountId: string;
  categoryId: string;
};

export async function createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
  const { data } = await api.post<Transaction>('/transactions', payload);
  return data;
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
