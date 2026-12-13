import { formatDate, monthEnd, monthKeyToDate, parseIsoDate, type MonthKey } from '@repo/shared';

import type { Account } from '@/domains/accounts/services/accounts';

// "1 – 30 nov 2026", como a topbar do artboard
export function periodButtonLabel(month: MonthKey): string {
  const start = monthKeyToDate(month);
  return `1 – ${parseIsoDate(monthEnd(start)).day} ${formatDate(start, 'shortMonthYear')}`;
}

// "Novembro 2026", o botão do celular
export function periodMonthLabel(month: MonthKey): string {
  const label = formatDate(monthKeyToDate(month), 'monthYear');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function accountCountLabel(count: number): string {
  return count === 1 ? '1 conta' : `${count} contas`;
}

export function accountFilterLabel(
  accountIds: string[],
  accounts: Pick<Account, 'id' | 'name'>[],
  filtered: boolean,
): string {
  if (!filtered || accountIds.length === 0) return 'Todas as contas';
  if (accountIds.length === 1) {
    return accounts.find((account) => account.id === accountIds[0])?.name ?? '1 conta';
  }
  return accountCountLabel(accountIds.length);
}
