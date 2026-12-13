import { describe, expect, it } from 'vitest';

import { averageSavingsRate, savingsRate } from '@/domains/dashboard/utils/savings-rate';

const flow = (income: number, expense: number) => ({ month: '2026-10', income, expense });

describe('savingsRate', () => {
  it('é a parte da receita que sobrou', () => {
    expect(savingsRate(685000, 431240)).toBeCloseTo(0.37, 2);
  });

  it('fica negativa quando as despesas passam das receitas', () => {
    expect(savingsRate(100000, 112000)).toBeCloseTo(-0.12);
  });

  it('sem receitas não existe', () => {
    expect(savingsRate(0, 5000)).toBeNull();
  });
});

describe('averageSavingsRate', () => {
  it('faz a média dos meses com receita', () => {
    expect(averageSavingsRate([flow(100, 80), flow(0, 50), flow(100, 60)])).toBeCloseTo(0.3);
  });

  it('sem nenhum mês com receita não existe', () => {
    expect(averageSavingsRate([flow(0, 10), flow(0, 0)])).toBeNull();
  });
});
