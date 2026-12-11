import { describe, expect, it } from 'vitest';

import { parseBudgetMonth, serializeBudgetMonth } from '@/domains/budgets/utils/budget-month';

const params = (query: string) => new URLSearchParams(query);

describe('mês do orçamento na URL', () => {
  it('lê o mês válido', () => {
    expect(parseBudgetMonth(params('mes=2027-01'), '2026-12')).toBe('2027-01');
  });

  it.each(['', 'mes=', 'mes=2026-13', 'mes=2026-11-01', 'mes=nov'])(
    'cai no mês atual com "%s"',
    (query) => {
      expect(parseBudgetMonth(params(query), '2026-12')).toBe('2026-12');
    },
  );

  it('só escreve o mês quando não é o atual', () => {
    expect(serializeBudgetMonth('2026-12', '2026-12')).toBe('');
    expect(serializeBudgetMonth('2026-11', '2026-12')).toBe('mes=2026-11');
  });
});
