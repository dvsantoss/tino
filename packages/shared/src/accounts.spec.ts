import { describe, expect, it } from 'vitest';

import { ACCOUNT_MESSAGES, ACCOUNT_TYPES, MAX_INITIAL_BALANCE } from './accounts.ts';

const NBSP = ' ';

describe('accounts', () => {
  it('lista os tipos na ordem dos grupos da tela', () => {
    expect(ACCOUNT_TYPES).toEqual(['CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD']);
  });

  it('limita o saldo inicial a R$ 10 milhões, abaixo do máximo do inteiro do banco', () => {
    expect(MAX_INITIAL_BALANCE).toBe(1_000_000_000);
    expect(MAX_INITIAL_BALANCE).toBeLessThan(2 ** 31);
  });

  it('monta as mensagens com os limites', () => {
    expect(ACCOUNT_MESSAGES.nameTooLong).toBe('Use até 40 caracteres.');
    expect(ACCOUNT_MESSAGES.balanceTooLarge).toBe(`O valor máximo é R$${NBSP}10.000.000,00.`);
  });
});
