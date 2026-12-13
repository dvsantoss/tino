import { describe, expect, it } from 'vitest';

import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';
import { buildCategoryBreakdown, splitVisible } from '@/domains/dashboard/utils/category-breakdown';

const ARTBOARD: [string, number][] = [
  ['Assinaturas', 18600],
  ['Moradia', 165000],
  ['Outros', 26000],
  ['Alimentação', 102040],
  ['Lazer', 41200],
  ['Transporte', 48600],
  ['Saúde', 29800],
];

function trends(
  rows: [string, number][],
  month = '2026-11',
): Pick<DashboardTrends, 'categories' | 'expenses'> {
  return {
    categories: rows.map(([name]) => ({ id: name, name, color: '#000000' })),
    expenses: rows.map(([name, amount]) => ({ month, categoryId: name, amount })),
  };
}

describe('buildCategoryBreakdown', () => {
  it('ordena o exemplo do artboard do maior para o menor e soma o total', () => {
    const { total, slices } = buildCategoryBreakdown(trends(ARTBOARD), '2026-11');

    expect(total).toBe(431240);
    expect(slices.map((slice) => slice.name)).toEqual([
      'Moradia',
      'Alimentação',
      'Transporte',
      'Lazer',
      'Saúde',
      'Outros',
      'Assinaturas',
    ]);
    expect(slices[0]!.share).toBeCloseTo(165000 / 431240);
  });

  it('usa só as linhas do mês pedido', () => {
    const data = trends([['Moradia', 165000]]);
    data.expenses.push({ month: '2026-10', categoryId: 'Moradia', amount: 99900 });

    const { total, slices } = buildCategoryBreakdown(data, '2026-11');

    expect(total).toBe(165000);
    expect(slices).toHaveLength(1);
    expect(slices[0]).toMatchObject({ amount: 165000, share: 1 });
  });

  it('desempata pelo nome', () => {
    const { slices } = buildCategoryBreakdown(
      trends([
        ['Saúde', 10000],
        ['Lazer', 10000],
        ['Alimentação', 10000],
      ]),
      '2026-11',
    );

    expect(slices.map((slice) => slice.name)).toEqual(['Alimentação', 'Lazer', 'Saúde']);
  });

  it('mês sem despesas tem total zero e nenhuma fatia', () => {
    expect(buildCategoryBreakdown(trends(ARTBOARD, '2026-10'), '2026-11')).toEqual({
      month: '2026-11',
      total: 0,
      slices: [],
    });
  });
});

describe('splitVisible', () => {
  it.each([
    [7, 5, 2],
    [5, 5, 0],
    [3, 3, 0],
  ])('com %d itens, mostra %d e esconde %d', (count, visible, hidden) => {
    const items = Array.from({ length: count }, (_, index) => index);

    const result = splitVisible(items, 5);

    expect(result.visible).toHaveLength(visible);
    expect(result.hidden).toHaveLength(hidden);
  });
});
