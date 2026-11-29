import { describe, expect, it } from 'vitest';

import type { Account } from '@/domains/accounts/services/accounts';
import { formatAccountCount, groupActiveAccounts } from '@/domains/accounts/utils/account-groups';

function account(name: string, type: Account['type'], archived = false, balance = 0): Account {
  return {
    id: name,
    name,
    type,
    initialBalance: 0,
    archived,
    balance,
    balanceHistory: Array<number>(7).fill(balance),
    lastTransactionDate: null,
  };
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

  it('soma o saldo de cada grupo, sem as arquivadas', () => {
    const groups = groupActiveAccounts([
      account('Conta corrente', 'CHECKING', false, 624030),
      account('Conta digital', 'CHECKING', false, 100000),
      account('Antiga', 'CHECKING', true, 999999),
      account('Cartão principal', 'CREDIT_CARD', false, -128490),
    ]);

    expect(groups.map((group) => [group.label, group.total])).toEqual([
      ['Contas bancárias', 724030],
      ['Cartões de crédito', -128490],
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
