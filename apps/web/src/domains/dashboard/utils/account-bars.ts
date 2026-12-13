import { ACCOUNT_TYPE_LABELS } from '@/domains/accounts/utils/account-groups';
import type { AccountBalance } from '@/domains/dashboard/services/dashboard';

export type AccountBar = AccountBalance & {
  typeLabel: string;
  // De 0 a 1: o saldo sobre o maior saldo, ambos em valor absoluto
  fraction: number;
  negative: boolean;
};

// Do maior saldo para o menor (os negativos por último), empate por nome; a maior tem a barra cheia
export function buildAccountBars(accounts: AccountBalance[]): AccountBar[] {
  const largest = Math.max(0, ...accounts.map(({ balance }) => Math.abs(balance)));
  return [...accounts]
    .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name, 'pt-BR'))
    .map((account) => ({
      ...account,
      typeLabel: ACCOUNT_TYPE_LABELS[account.type],
      fraction: largest === 0 ? 0 : Math.abs(account.balance) / largest,
      negative: account.balance < 0,
    }));
}
