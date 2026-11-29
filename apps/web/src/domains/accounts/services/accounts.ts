import type { AccountType, IsoDate } from '@repo/shared';

import { api } from '@/shared/lib/api';

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  // Centavos com sinal: no cartão, dívida é negativa
  initialBalance: number;
  archived: boolean;
  // Centavos com sinal: saldo inicial + transações até hoje
  balance: number;
  // 7 saldos: fim de cada um dos 6 meses anteriores e hoje
  balanceHistory: number[];
  lastTransactionDate: IsoDate | null;
};

export type AccountPayload = Pick<Account, 'name' | 'type' | 'initialBalance'>;

export type UpdateAccountPayload = Partial<AccountPayload & { archived: boolean }>;

export async function listAccounts(): Promise<Account[]> {
  const { data } = await api.get<Account[]>('/accounts');
  return data;
}

export async function createAccount(payload: AccountPayload): Promise<Account> {
  const { data } = await api.post<Account>('/accounts', payload);
  return data;
}

export async function updateAccount(id: string, payload: UpdateAccountPayload): Promise<Account> {
  const { data } = await api.patch<Account>(`/accounts/${id}`, payload);
  return data;
}

export async function deleteAccount(id: string): Promise<void> {
  await api.delete(`/accounts/${id}`);
}
