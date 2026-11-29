import { describe, expect, it } from 'vitest';

import type { Account } from '@/domains/accounts/services/accounts';
import { composeAssets, formatShare } from '@/domains/accounts/utils/asset-composition';

function account(name: string, balance: number, archived = false): Account {
  return {
    id: name,
    name,
    type: 'CHECKING',
    initialBalance: 0,
    archived,
    balance,
    balanceHistory: Array<number>(7).fill(balance),
    lastTransactionDate: null,
  };
}

describe('composeAssets', () => {
  it('ordena do maior para o menor, com porcentagens e cores do exemplo', () => {
    const slices = composeAssets([
      account('Conta corrente', 624030),
      account('Conta digital', 100000),
      account('Reserva', 1085000),
      account('Carteira', 34025),
      account('Cartão', -128490),
    ]);

    expect(slices.map((slice) => [slice.name, formatShare(slice.share), slice.colorClass])).toEqual(
      [
        ['Reserva', '58,9%', 'bg-ink'],
        ['Conta corrente', '33,9%', 'bg-muted'],
        ['Conta digital', '5,4%', 'bg-hatch'],
        ['Carteira', '1,8%', 'bg-mist'],
      ],
    );
  });

  it('com 5 ou mais ativos, mostra os 3 maiores e "Outras contas"', () => {
    const slices = composeAssets([
      account('A', 500),
      account('B', 400),
      account('C', 300),
      account('D', 200),
      account('E', 100),
    ]);

    expect(slices.map((slice) => [slice.name, slice.cents, slice.colorClass])).toEqual([
      ['A', 500, 'bg-ink'],
      ['B', 400, 'bg-muted'],
      ['C', 300, 'bg-hatch'],
      ['Outras contas', 300, 'bg-mist'],
    ]);
  });

  it('empate mantém a ordem da lista', () => {
    expect(
      composeAssets([account('Primeira', 100), account('Segunda', 100)]).map((s) => s.name),
    ).toEqual(['Primeira', 'Segunda']);
  });

  it('deixa de fora negativos, zeros e arquivadas', () => {
    const slices = composeAssets([
      account('Ativa', 100),
      account('Devedora', -50),
      account('Zerada', 0),
      account('Velha', 900, true),
    ]);

    expect(slices.map((slice) => [slice.name, slice.share])).toEqual([['Ativa', 1]]);
  });

  it('sem ativos, a lista é vazia', () => {
    expect(composeAssets([account('Cartão', -100)])).toEqual([]);
    expect(composeAssets([])).toEqual([]);
  });
});

describe('formatShare', () => {
  it('usa uma casa e vírgula', () => {
    expect(formatShare(0.5887)).toBe('58,9%');
    expect(formatShare(1)).toBe('100,0%');
    expect(formatShare(0)).toBe('0,0%');
  });
});
