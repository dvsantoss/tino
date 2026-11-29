import { describe, expect, it } from 'vitest';

import type { Account } from '@/domains/accounts/services/accounts';
import { summarizeNetWorth } from '@/domains/accounts/utils/net-worth';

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

const EXAMPLE = [
  account('Conta corrente', 624030),
  account('Conta digital', 100000),
  account('Reserva', 1085000),
  account('Carteira', 34025),
  account('Cartão', -128490),
];

describe('summarizeNetWorth', () => {
  it('calcula o exemplo da spec', () => {
    expect(summarizeNetWorth(EXAMPLE)).toEqual({
      netWorth: 1714565,
      assets: 1843055,
      liabilities: 128490,
    });
  });

  it('transferência entre contas não muda o patrimônio', () => {
    const moved = EXAMPLE.map((item) =>
      item.name === 'Conta corrente'
        ? account(item.name, item.balance - 20000)
        : item.name === 'Reserva'
          ? account(item.name, item.balance + 20000)
          : item,
    );

    expect(summarizeNetWorth(moved).netWorth).toBe(1714565);
  });

  it('cheque especial vira passivo', () => {
    expect(summarizeNetWorth([account('Corrente', -20000)])).toEqual({
      netWorth: -20000,
      assets: 0,
      liabilities: 20000,
    });
  });

  it('cartão com crédito vira ativo', () => {
    expect(summarizeNetWorth([account('Cartão', 5000)])).toMatchObject({ assets: 5000 });
  });

  it('saldo zero fica fora', () => {
    expect(summarizeNetWorth([account('Zerada', 0)])).toEqual({
      netWorth: 0,
      assets: 0,
      liabilities: 0,
    });
  });

  it('arquivada fica fora', () => {
    expect(summarizeNetWorth([account('Velha', 99999, true), account('Nova', 100)])).toEqual({
      netWorth: 100,
      assets: 100,
      liabilities: 0,
    });
  });

  it('patrimônio pode ser negativo', () => {
    expect(summarizeNetWorth([account('Cartão', -128490)]).netWorth).toBe(-128490);
  });
});
