import { describe, expect, it } from 'vitest';

import {
  categoryLabel,
  categoryOptions,
  subcategoriesOf,
  topLevelIdOf,
} from '@/domains/transactions/utils/category-options';
import { category } from '@/shared/testing/fixtures';

const LEISURE = category({ id: 'leisure', name: 'Lazer', monthTotal: 500 });
const SHOWS = category({ id: 'shows', name: 'Shows', parentId: 'leisure' });
const TRIPS = category({ id: 'trips', name: 'Viagens', parentId: 'leisure', monthTotal: 100 });
const HEALTH = category({ id: 'health', name: 'Saúde' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME' });
const CATEGORIES = [SHOWS, HEALTH, SALARY, LEISURE, TRIPS];

describe('category-options', () => {
  it('lista só as categorias do tipo, com as subcategorias', () => {
    expect(categoryOptions(CATEGORIES, 'EXPENSE').map(({ category: { id } }) => id)).toEqual([
      'leisure',
      'health',
    ]);
    expect(categoryOptions(CATEGORIES, 'INCOME').map(({ category: { id } }) => id)).toEqual([
      'salary',
    ]);
  });

  it('marca na primeira fileira a categoria ou o pai da subcategoria', () => {
    expect(topLevelIdOf(CATEGORIES, 'leisure')).toBe('leisure');
    expect(topLevelIdOf(CATEGORIES, 'shows')).toBe('leisure');
    expect(topLevelIdOf(CATEGORIES, '')).toBeNull();
  });

  it('devolve as subcategorias da escolhida', () => {
    expect(subcategoriesOf(CATEGORIES, 'leisure').map(({ id }) => id)).toEqual(['trips', 'shows']);
    expect(subcategoriesOf(CATEGORIES, 'health')).toEqual([]);
    expect(subcategoriesOf(CATEGORIES, null)).toEqual([]);
  });

  it('monta o rótulo com o pai', () => {
    expect(categoryLabel(CATEGORIES, 'shows')).toBe('Lazer › Shows');
    expect(categoryLabel(CATEGORIES, 'health')).toBe('Saúde');
    expect(categoryLabel(CATEGORIES, 'unknown')).toBe('');
  });
});
