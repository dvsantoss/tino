import type { EntryType, IsoDate } from '@repo/shared';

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
