import { describe, expect, it } from 'vitest';

import { buildCategoryTotals } from '@modules/categories/categories.totals.js';

const FOOD = { id: 'food', parentId: null, type: 'EXPENSE' as const };
const MARKET = { id: 'market', parentId: 'food', type: 'EXPENSE' as const };
const SALARY = { id: 'salary', parentId: null, type: 'INCOME' as const };

describe('buildCategoryTotals', () => {
  it('soma as subcategorias no pai e dá o total da despesa positivo', () => {
    const totals = buildCategoryTotals(
      [FOOD, MARKET],
      [
        { categoryId: 'food', count: 2, sum: -5000 },
        { categoryId: 'market', count: 3, sum: -7000 },
      ],
      [
        { categoryId: 'food', count: 1, sum: -2000 },
        { categoryId: 'market', count: 1, sum: -3000 },
      ],
    );

    expect(totals.get('food')).toEqual({ transactionCount: 5, monthCount: 2, monthTotal: 5000 });
    expect(totals.get('market')).toEqual({ transactionCount: 3, monthCount: 1, monthTotal: 3000 });
  });

  it('mantém o sinal da receita', () => {
    const totals = buildCategoryTotals(
      [SALARY],
      [{ categoryId: 'salary', count: 1, sum: 500000 }],
      [{ categoryId: 'salary', count: 1, sum: 500000 }],
    );

    expect(totals.get('salary')?.monthTotal).toBe(500000);
  });

  it('zera a categoria sem transações e ignora transação sem categoria', () => {
    const totals = buildCategoryTotals([FOOD], [{ categoryId: null, count: 4, sum: -100 }], []);

    expect(totals.get('food')).toEqual({ transactionCount: 0, monthCount: 0, monthTotal: 0 });
  });

  it('conta o histórico mesmo quando o mês não tem lançamento', () => {
    const totals = buildCategoryTotals([FOOD], [{ categoryId: 'food', count: 2, sum: -900 }], []);

    expect(totals.get('food')).toEqual({ transactionCount: 2, monthCount: 0, monthTotal: 0 });
  });
});
