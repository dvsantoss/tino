import { describe, expect, it } from 'vitest';

import type { Account } from '@/domains/accounts/services/accounts';
import { formatAccountCount, groupActiveAccounts } from '@/domains/accounts/utils/account-groups';

function account(name: string, type: Account['type'], archived = false): Account {
  return { id: name, name, type, initialBalance: 0, archived };
}

describe('groupActiveAccounts', () => {
  it('agrupa na ordem da tela, sem grupo vazio e sem arquivadas, mantendo a ordem da API', () => {
    const groups = groupActiveAccounts([
      account('Cartão principal', 'CREDIT_CARD'),
      account('Conta corrente', 'CHECKING'),
      account('Carteira', 'CASH'),
      account('Conta digital', 'CHECKING'),
      account('Poupança antiga', 'SAVINGS', true),
    ]);

    expect(groups.map((group) => [group.label, group.accounts.map((item) => item.name)])).toEqual([
      ['Contas bancárias', ['Conta corrente', 'Conta digital']],
      ['Dinheiro', ['Carteira']],
      ['Cartões de crédito', ['Cartão principal']],
    ]);
  });

  it('sem contas ativas, não há grupos', () => {
    expect(groupActiveAccounts([account('Antiga', 'CASH', true)])).toEqual([]);
  });
});

describe('formatAccountCount', () => {
  it('usa singular e plural', () => {
    expect(formatAccountCount(1)).toBe('1 conta');
    expect(formatAccountCount(2)).toBe('2 contas');
  });
});
