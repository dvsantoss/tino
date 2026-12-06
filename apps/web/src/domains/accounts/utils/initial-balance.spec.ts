import { describe, expect, it } from 'vitest';

import {
  formatBalanceInput,
  initialBalanceLabel,
  toFormBalance,
  toStoredBalance,
} from '@/domains/accounts/utils/initial-balance';

const MINUS = '−';

describe('saldo inicial', () => {
  it('no cartão, guarda a dívida digitada em positivo como negativa e mostra de volta em positivo', () => {
    expect(toStoredBalance('CREDIT_CARD', 128490)).toBe(-128490);
    expect(toFormBalance('CREDIT_CARD', -128490)).toBe(128490);
  });

  it('no cartão, valor negativo digitado vira crédito', () => {
    expect(toStoredBalance('CREDIT_CARD', -5000)).toBe(5000);
  });

  it('nos outros tipos, guarda como digitado, inclusive negativo', () => {
    expect(toStoredBalance('CHECKING', 123456)).toBe(123456);
    expect(toStoredBalance('CHECKING', -20000)).toBe(-20000);
    expect(toFormBalance('SAVINGS', 5000)).toBe(5000);
  });

  it('zero continua zero, sem -0', () => {
    expect(Object.is(toStoredBalance('CREDIT_CARD', 0), 0)).toBe(true);
  });

  it('ao trocar de tipo, o número digitado é o mesmo e o sinal segue o tipo novo', () => {
    const typed = toFormBalance('CHECKING', 50000);

    expect(toStoredBalance('CREDIT_CARD', typed)).toBe(-50000);
  });

  it('formata o campo de edição sem símbolo, pelo ponto de vista do formulário', () => {
    expect(formatBalanceInput('CREDIT_CARD', -128490)).toBe('1.284,90');
    expect(formatBalanceInput('CHECKING', -20000)).toBe(`${MINUS}200,00`);
    expect(formatBalanceInput('CASH', 0)).toBe('0,00');
  });

  it('chama o campo de saldo devedor no cartão', () => {
    expect(initialBalanceLabel('CREDIT_CARD')).toBe('Saldo devedor inicial');
    expect(initialBalanceLabel('CASH')).toBe('Saldo inicial');
  });
});
