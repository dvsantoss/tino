import { describe, expect, it } from 'vitest';

import type { Category } from '@/domains/categories/services/categories';
import {
  buildCategoryTree,
  countByType,
  expandedCategoryId,
  resolveSelectedId,
} from '@/domains/categories/utils/category-tree';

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

const HOUSING = category({ id: 'housing', name: 'Moradia', monthTotal: 165000 });
const FOOD = category({ id: 'food', name: 'Alimentação', monthTotal: 102040 });
const MARKET = category({ id: 'market', name: 'Mercado', parentId: 'food', monthTotal: 61230 });
const DELIVERY = category({
  id: 'delivery',
  name: 'Delivery',
  parentId: 'food',
  monthTotal: 16940,
});
const LEISURE = category({ id: 'leisure', name: 'Lazer' });
const ASSINATURAS = category({ id: 'subs', name: 'Assinaturas' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME', monthTotal: 500000 });
const ALL = [LEISURE, DELIVERY, SALARY, FOOD, ASSINATURAS, MARKET, HOUSING];

describe('buildCategoryTree', () => {
  it('lista só o tipo pedido, do maior total para o menor, desempatando por nome', () => {
    const tree = buildCategoryTree(ALL, 'EXPENSE');

    expect(tree.map((node) => node.category.name)).toEqual([
      'Moradia',
      'Alimentação',
      'Assinaturas',
      'Lazer',
    ]);
  });

  it('aninha as subcategorias, também por maior total', () => {
    const food = buildCategoryTree(ALL, 'EXPENSE').find((node) => node.category.id === 'food');

    expect(food?.subcategories.map((child) => child.name)).toEqual(['Mercado', 'Delivery']);
  });

  it('devolve lista vazia para um tipo sem categorias', () => {
    expect(buildCategoryTree([HOUSING], 'INCOME')).toEqual([]);
  });
});

describe('countByType', () => {
  it('conta só as categorias de primeiro nível', () => {
    expect(countByType(ALL)).toEqual({ EXPENSE: 4, INCOME: 1 });
  });
});

describe('resolveSelectedId', () => {
  const tree = buildCategoryTree(ALL, 'EXPENSE');

  it('mantém a seleção quando ela está na aba, inclusive uma subcategoria', () => {
    expect(resolveSelectedId(tree, 'leisure')).toBe('leisure');
    expect(resolveSelectedId(tree, 'market')).toBe('market');
  });

  it('cai na primeira da lista sem seleção ou com seleção de outra aba', () => {
    expect(resolveSelectedId(tree, null)).toBe('housing');
    expect(resolveSelectedId(tree, 'salary')).toBe('housing');
  });

  it('devolve nulo quando a aba está vazia', () => {
    expect(resolveSelectedId([], 'food')).toBeNull();
  });
});

describe('expandedCategoryId', () => {
  it('abre a própria categoria ou o pai da subcategoria selecionada', () => {
    expect(expandedCategoryId(ALL, 'food')).toBe('food');
    expect(expandedCategoryId(ALL, 'market')).toBe('food');
    expect(expandedCategoryId(ALL, null)).toBeNull();
  });
});
