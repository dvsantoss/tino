import type { Account } from '@/domains/accounts/services/accounts';

export type NetWorth = {
  netWorth: number;
  assets: number;
  // Em valor positivo
  liabilities: number;
};

// Só contas ativas: saldo positivo é ativo, negativo é passivo e zero fica fora
export function summarizeNetWorth(accounts: Account[]): NetWorth {
  let assets = 0;
  let liabilities = 0;

  for (const account of accounts) {
    if (account.archived) continue;
    if (account.balance > 0) assets += account.balance;
    else liabilities -= account.balance;
  }

  return { netWorth: assets - liabilities, assets, liabilities };
}
