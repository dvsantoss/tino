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

export type NetWorthPoint = {
  date: IsoDate;
  // Centavos com sinal: soma dos saldos das contas ativas na data
  amount: number;
};

export type AccountPayload = Pick<Account, 'name' | 'type' | 'initialBalance'>;

export type UpdateAccountPayload = Partial<AccountPayload & { archived: boolean }>;

export async function listAccounts(): Promise<Account[]> {
  const { data } = await api.get<Account[]>('/accounts');
  return data;
}

// 12 pontos: o fim de cada um dos 11 meses anteriores e hoje
export async function getNetWorthHistory(): Promise<NetWorthPoint[]> {
  const { data } = await api.get<{ points: NetWorthPoint[] }>('/accounts/net-worth-history');
  return data.points;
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
