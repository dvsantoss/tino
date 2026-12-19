import { IMPORT_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { category } from '@/shared/testing/fixtures';

import { matchCategory } from './category-match';

const categories = [
  category({ id: 'food', name: 'Alimentação' }),
  category({ id: 'market', name: 'Mercado', parentId: 'food' }),
  category({ id: 'leisure', name: 'Lazer' }),
  category({ id: 'shows', name: 'Shows', parentId: 'leisure' }),
  category({ id: 'other', name: 'Outros' }),
  category({ id: 'other-market', name: 'Mercado', parentId: 'other' }),
  category({ id: 'trips', name: 'Viagens', parentId: 'leisure' }),
  category({ id: 'salary', name: 'Salário', type: 'INCOME' }),
];

describe('matchCategory', () => {
  it('acha a categoria sem acento, maiúscula ou espaços extras', () => {
    expect(matchCategory('  alimentacao ', 'EXPENSE', categories)).toEqual({
      categoryId: 'food',
      warning: null,
    });
  });

  it('aceita "Categoria › Subcategoria" e "Categoria > Subcategoria"', () => {
    expect(matchCategory('Lazer › Shows', 'EXPENSE', categories).categoryId).toBe('shows');
    expect(matchCategory('LAZER>shows', 'EXPENSE', categories).categoryId).toBe('shows');
  });

  it('aceita o nome só da subcategoria quando ele é único no tipo', () => {
    expect(matchCategory('viagens', 'EXPENSE', categories).categoryId).toBe('trips');
    expect(matchCategory('Mercado', 'EXPENSE', categories)).toEqual({
      categoryId: null,
      warning: IMPORT_MESSAGES.categoryNotFound('Mercado'),
    });
  });

  it('avisa a categoria do tipo errado e a que não existe', () => {
    expect(matchCategory('Salário', 'EXPENSE', categories)).toEqual({
      categoryId: null,
      warning: IMPORT_MESSAGES.categoryWrongType('Salário', 'INCOME'),
    });
    expect(matchCategory('Pets', 'EXPENSE', categories)).toEqual({
      categoryId: null,
      warning: IMPORT_MESSAGES.categoryNotFound('Pets'),
    });
  });

  it('sem categoria pede para escolher uma', () => {
    expect(matchCategory('', 'INCOME', categories)).toEqual({
      categoryId: null,
      warning: IMPORT_MESSAGES.categoryRequired,
    });
  });
});
