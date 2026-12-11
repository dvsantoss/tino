import { describe, expect, it } from 'vitest';

import { buildProgressSummary, progressPhase } from '@/domains/budgets/utils/budget-progress';
import type { BudgetRow } from '@/domains/budgets/utils/budget-rows';
import { category } from '@/shared/testing/fixtures';

function row(amount: number | null, spent: number, committed = 0): BudgetRow {
  return {
    category: category({ id: crypto.randomUUID(), name: 'Moradia' }),
    subtitle: '',
    amount,
    spent,
    committed,
    remaining: amount === null ? null : amount - spent - committed,
    percent: amount === null ? null : spent / amount,
    level: null,
    history: [],
  };
}

const rows = [row(170000, 165000, 9990), row(90000, 102040), row(null, 26000, 80000)];

describe('progressPhase', () => {
  it.each([
    ['2026-10', 'past'],
    ['2026-11', 'current'],
    ['2026-12', 'future'],
    ['2027-01', 'future'],
  ] as const)('%s é %s com hoje em 22/11/2026', (month, phase) => {
    expect(progressPhase(month, '2026-11-22')).toBe(phase);
  });
});

describe('buildProgressSummary', () => {
  it('soma só as categorias orçadas e calcula o livre com o comprometido', () => {
    const summary = buildProgressSummary(rows, { month: '2026-11', today: '2026-11-22' });

    expect(summary).toMatchObject({
      phase: 'current',
      lastDay: '2026-11-30',
      daysInMonth: 30,
      hasBudget: true,
      budgeted: 260000,
      spent: 267040,
      committed: 9990,
      free: -17030,
      daysLeft: 9,
      dailyAllowance: null,
    });
  });

  it('divide o livre pelos dias que faltam contando hoje, arredondando para baixo', () => {
    const summary = buildProgressSummary([row(430000, 405240)], {
      month: '2026-11',
      today: '2026-11-22',
    });

    expect(summary.free).toBe(24760);
    expect(summary.daysLeft).toBe(9);
    expect(summary.dailyAllowance).toBe(2751);
  });

  it('compara o gasto com o ideal linear até hoje', () => {
    const above = buildProgressSummary([row(430000, 405240, 9990)], {
      month: '2026-11',
      today: '2026-11-22',
    });
    const below = buildProgressSummary([row(430000, 100000)], {
      month: '2026-11',
      today: '2026-11-22',
    });

    expect(above.idealToDate).toBe(315333);
    expect(above.paceDiff).toBe(89907);
    expect(above.todayMarker).toBeCloseTo(22 / 30);
    expect(below.paceDiff).toBe(-215333);
  });

  it('sem valor diário quando o livre é zero', () => {
    const summary = buildProgressSummary([row(100000, 100000)], {
      month: '2026-11',
      today: '2026-11-22',
    });

    expect(summary.free).toBe(0);
    expect(summary.dailyAllowance).toBeNull();
  });

  it('no mês passado não tem dias, valor diário, ideal nem hoje', () => {
    const summary = buildProgressSummary([row(100000, 80000)], {
      month: '2026-10',
      today: '2026-11-22',
    });

    expect(summary).toMatchObject({
      phase: 'past',
      free: 20000,
      daysLeft: 0,
      dailyAllowance: null,
      idealToDate: null,
      paceDiff: null,
      todayMarker: null,
    });
  });

  it('no mês futuro, divide pelos dias do mês inteiro, sem ideal nem hoje', () => {
    const summary = buildProgressSummary([row(170000, 0, 165000)], {
      month: '2026-12',
      today: '2026-11-22',
    });

    expect(summary).toMatchObject({
      phase: 'future',
      free: 5000,
      daysLeft: 31,
      dailyAllowance: 161,
      idealToDate: null,
      todayMarker: null,
    });
  });

  it('sem orçamento no mês, hasBudget é falso', () => {
    const summary = buildProgressSummary([row(null, 5000)], {
      month: '2026-11',
      today: '2026-11-22',
    });

    expect(summary).toMatchObject({ hasBudget: false, budgeted: 0, spent: 0, free: 0 });
  });
});
