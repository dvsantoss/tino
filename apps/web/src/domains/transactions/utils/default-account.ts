import { groupActiveAccounts } from '@/domains/accounts/utils/account-groups';
import type { Account } from '@/domains/accounts/services/accounts';

export const LAST_ACCOUNT_STORAGE_KEY = 'tino:last-account-id';

// Contas ativas na ordem da tela de Contas
export function activeAccountsInOrder(accounts: Account[]): Account[] {
  return groupActiveAccounts(accounts).flatMap((group) => group.accounts);
}

// A última usada, se continua ativa; senão, a primeira ativa
export function suggestAccountId(accounts: Account[], lastAccountId: string | null): string {
  const active = activeAccountsInOrder(accounts);
  const last = active.find((account) => account.id === lastAccountId);
  return (last ?? active[0])?.id ?? '';
}

// Sem localStorage (modo privado, cota cheia), a sugestão só cai na primeira conta
export function readLastAccountId(): string | null {
  try {
    return window.localStorage.getItem(LAST_ACCOUNT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveLastAccountId(accountId: string): void {
  try {
    window.localStorage.setItem(LAST_ACCOUNT_STORAGE_KEY, accountId);
  } catch {
    // Só perde a sugestão da próxima vez
  }
}
