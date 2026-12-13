import { describe, expect, it } from 'vitest';

import type { AccountBalance } from '@/domains/dashboard/services/dashboard';
import { buildAccountBars } from '@/domains/dashboard/utils/account-bars';

function account(name: string, balance: number, type: AccountBalance['type'] = 'CHECKING') {
  return { id: name, name, type, balance };
}

// Exemplo do artboard, em ordem de criação
const EXAMPLE = [
  account('Conta corrente', 624030),
  account('Carteira', 34025, 'CASH'),
  account('Reserva de emergência', 1085000, 'SAVINGS'),
  account('Conta digital', 100000),
];

describe('buildAccountBars', () => {
  it('ordena do maior saldo para o menor, com o rótulo do tipo', () => {
    const bars = buildAccountBars(EXAMPLE);

    expect(bars.map(({ name, typeLabel }) => [name, typeLabel])).toEqual([
      ['Reserva de emergência', 'Poupança'],
      ['Conta corrente', 'Conta corrente'],
      ['Conta digital', 'Conta corrente'],
      ['Carteira', 'Dinheiro'],
    ]);
  });

  it('enche a barra da maior e deixa as outras proporcionais', () => {
    const [reserve, checking, digital, wallet] = buildAccountBars(EXAMPLE);

    expect(reserve!.fraction).toBe(1);
    expect(checking!.fraction).toBeCloseTo(0.575, 3);
    expect(digital!.fraction).toBeCloseTo(0.092, 3);
    expect(wallet!.fraction).toBeCloseTo(0.031, 3);
  });

  it('põe a conta negativa no fim, marcada, com a barra pelo valor absoluto', () => {
    const bars = buildAccountBars([
      account('Cartão', -128490, 'CREDIT_CARD'),
      account('Conta corrente', 624030),
    ]);

    expect(bars.map(({ name, negative }) => [name, negative])).toEqual([
      ['Conta corrente', false],
      ['Cartão', true],
    ]);
    expect(bars[1]!.typeLabel).toBe('Cartão de crédito');
    expect(bars[1]!.fraction).toBeCloseTo(128490 / 624030, 6);
  });

  it('a negativa maior que todas tem a barra cheia', () => {
    const bars = buildAccountBars([account('Cartão', -200000), account('Carteira', 50000)]);

    expect(bars.map(({ fraction }) => fraction)).toEqual([0.25, 1]);
  });

  it('com todos os saldos zerados, nenhuma barra', () => {
    const bars = buildAccountBars([account('B', 0), account('A', 0)]);

    expect(bars.map(({ name, fraction, negative }) => [name, fraction, negative])).toEqual([
      ['A', 0, false],
      ['B', 0, false],
    ]);
  });

  it('não muda a lista recebida', () => {
    const accounts = [account('A', 1), account('B', 2)];

    buildAccountBars(accounts);

    expect(accounts.map(({ name }) => name)).toEqual(['A', 'B']);
  });
});
