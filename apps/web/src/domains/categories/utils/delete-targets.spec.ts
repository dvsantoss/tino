import { describe, expect, it } from 'vitest';

import type { Category } from '@/domains/categories/services/categories';
import { getDeleteTargets } from '@/domains/categories/utils/delete-targets';

function category(overrides: Partial<Category> & Pick<Category, 'id' | 'name'>): Category {
  return {
    parentId: null,
    type: 'EXPENSE',
    color: '#E0A44A',
    transactionCount: 0,
    monthCount: 0,
    monthTotal: 0,
    ...overrides,
  };
}

const FOOD = category({ id: 'food', name: 'Alimentação' });
const MARKET = category({ id: 'market', name: 'Mercado', parentId: 'food' });
const LEISURE = category({ id: 'leisure', name: 'Lazer' });
const LEISURE_SHOWS = category({ id: 'shows', name: 'Shows', parentId: 'leisure' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME' });
const ALL = [FOOD, MARKET, LEISURE, LEISURE_SHOWS, SALARY];

describe('getDeleteTargets', () => {
  it('exclui a própria categoria, as subcategorias dela e o outro tipo', () => {
    expect(getDeleteTargets(ALL, FOOD).map((target) => target.id)).toEqual(['leisure', 'shows']);
  });

  it('rotula a subcategoria com o nome do pai e ordena pelo rótulo', () => {
    expect(getDeleteTargets(ALL, SALARY)).toEqual([]);
    expect(getDeleteTargets(ALL, MARKET)).toEqual([
      { id: 'food', label: 'Alimentação' },
      { id: 'leisure', label: 'Lazer' },
      { id: 'shows', label: 'Lazer › Shows' },
    ]);
  });
});
