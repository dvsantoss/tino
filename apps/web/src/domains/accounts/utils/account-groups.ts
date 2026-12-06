import { ACCOUNT_TYPES, type AccountType } from '@repo/shared';

import type { Account } from '@/domains/accounts/services/accounts';

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: 'Conta corrente',
  SAVINGS: 'Poupança',
  CASH: 'Dinheiro',
  CREDIT_CARD: 'Cartão de crédito',
};

export const ACCOUNT_GROUP_LABELS: Record<AccountType, string> = {
  CHECKING: 'Contas bancárias',
  SAVINGS: 'Reservas',
  CASH: 'Dinheiro',
  CREDIT_CARD: 'Cartões de crédito',
};

export type AccountGroup = {
  type: AccountType;
  label: string;
  accounts: Account[];
  total: number;
};

// Grupos na ordem da tela, só com as contas ativas e sem grupo vazio; dentro, mantém a ordem da API
export function groupActiveAccounts(accounts: Account[]): AccountGroup[] {
  return ACCOUNT_TYPES.map((type) => {
    const groupAccounts = accounts.filter((account) => account.type === type && !account.archived);
    return {
      type,
      label: ACCOUNT_GROUP_LABELS[type],
      accounts: groupAccounts,
      total: groupAccounts.reduce((sum, account) => sum + account.balance, 0),
    };
  }).filter((group) => group.accounts.length > 0);
}

export function formatAccountCount(count: number): string {
  return count === 1 ? '1 conta' : `${count} contas`;
}
