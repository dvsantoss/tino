import { describe, expect, it } from 'vitest';

import { buildHistoryBars } from '@/domains/budgets/utils/history-bars';

const history = [
  { month: '2026-06', spent: 88000, budget: 90000 },
  { month: '2026-07', spent: 95000, budget: 90000 },
  { month: '2026-08', spent: 0, budget: null },
  { month: '2026-09', spent: 120000, budget: null },
  { month: '2026-10', spent: 60000, budget: 90000 },
  { month: '2026-11', spent: 102040, budget: 90000 },
];

describe('buildHistoryBars', () => {
  it('mede cada barra pelo maior gasto ou orçamento dos 6 meses', () => {
    const bars = buildHistoryBars(history, 'alert');

    expect(bars.map((bar) => bar.height)).toEqual([
      `${(88000 / 120000) * 100}%`,
      `${(95000 / 120000) * 100}%`,
      '0%',
      '100%',
      '50%',
      `${(102040 / 120000) * 100}%`,
    ]);
  });

  it('destaca os meses que passaram do orçamento daquele mês e o mês da tela', () => {
    expect(buildHistoryBars(history, 'alert').map((bar) => bar.tone)).toEqual([
      'base',
      'over',
      'base',
      'base',
      'base',
      'current-alert',
    ]);
    expect(buildHistoryBars(history, 'caution').at(-1)!.tone).toBe('current');
    expect(buildHistoryBars(history, null).at(-1)!.tone).toBe('current');
  });

  it('meses sem gasto nem orçamento ficam com altura zero', () => {
    const empty = history.map((item) => ({ ...item, spent: 0, budget: null }));

    expect(buildHistoryBars(empty, null).every((bar) => bar.height === '0%')).toBe(true);
  });
});
