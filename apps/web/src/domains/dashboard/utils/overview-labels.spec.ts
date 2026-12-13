import { describe, expect, it } from 'vitest';

import {
  accountCountLabel,
  accountFilterLabel,
  periodButtonLabel,
  periodMonthLabel,
} from '@/domains/dashboard/utils/overview-labels';

const accounts = [
  { id: 'a', name: 'Conta corrente' },
  { id: 'b', name: 'Carteira' },
];

describe('rótulos da visão geral', () => {
  it.each([
    ['2026-11', '1 – 30 nov 2026'],
    ['2027-02', '1 – 28 fev 2027'],
  ])('período de %s', (month, label) => {
    expect(periodButtonLabel(month)).toBe(label);
  });

  it('mês do celular com inicial maiúscula', () => {
    expect(periodMonthLabel('2026-11')).toBe('Novembro 2026');
  });

  it('conta no singular e no plural', () => {
    expect(accountCountLabel(1)).toBe('1 conta');
    expect(accountCountLabel(4)).toBe('4 contas');
  });

  it('filtro: todas, o nome de uma ou a quantidade', () => {
    expect(accountFilterLabel(['a', 'b'], accounts, false)).toBe('Todas as contas');
    expect(accountFilterLabel(['b'], accounts, true)).toBe('Carteira');
    expect(accountFilterLabel(['a', 'b'], accounts, true)).toBe('2 contas');
  });
});
