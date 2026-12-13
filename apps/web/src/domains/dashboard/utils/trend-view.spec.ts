import { describe, expect, it } from 'vitest';

import type { DashboardTrends } from '@/domains/dashboard/services/dashboard';
import { buildTrendView } from '@/domains/dashboard/utils/trend-view';

const trends: DashboardTrends = {
  month: '2026-11',
  today: '2026-11-22',
  months: Array.from({ length: 12 }, (_, index) => ({
    month: `2026-${String(index + 1).padStart(2, '0')}` as `${number}-${number}`,
    income: 100000,
    expense: 50000,
    balance: index === 11 ? null : -300000 + index * 100000,
  })),
  categories: [{ id: 'a', name: 'Moradia', color: '#6E7FD9' }],
  expenses: [{ month: '2026-12', categoryId: 'a', amount: 700000 }],
};

describe('visão do gráfico', () => {
  it('o mês da tela fica marcado no lugar dele, no desktop e no celular', () => {
    const view = { ...trends, month: '2026-09' as const, today: '2026-12-10' as const };

    expect(buildTrendView(view, 'income-expense', true)).toMatchObject({ selectedIndex: 8 });
    expect(buildTrendView(view, 'income-expense', false).months).toHaveLength(6);
    expect(buildTrendView(view, 'income-expense', false)).toMatchObject({ selectedIndex: 2 });
  });

  it('a escala é a dos valores do tipo escolhido', () => {
    expect(buildTrendView(trends, 'income-expense', true).scale.max).toBe(100000);
    expect(buildTrendView(trends, 'balance', true).scale.min).toBeLessThan(0);
    expect(buildTrendView(trends, 'categories', true).scale.max).toBeGreaterThanOrEqual(700000);
  });
});
