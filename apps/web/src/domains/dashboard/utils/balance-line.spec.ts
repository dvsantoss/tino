import { describe, expect, it } from 'vitest';

import { balanceLinePaths, balanceLinePoints } from '@/domains/dashboard/utils/balance-line';
import { trendScale } from '@/domains/dashboard/utils/trend-scale';

const month = (balance: number | null) => ({
  month: '2026-11' as const,
  income: 0,
  expense: 0,
  balance,
});

describe('linha do saldo', () => {
  it('um ponto no centro de cada coluna com saldo; para no último mês até hoje', () => {
    const months = [month(100000), month(200000), month(null), month(null)];
    const scale = trendScale([100000, 200000]);

    const points = balanceLinePoints(months, scale);

    expect(points.map((point) => point.index)).toEqual([0, 1]);
    expect(points.map((point) => point.x)).toEqual([12.5, 37.5]);
    expect(points[1]!.y).toBe(0);
  });

  it('a área fecha na linha do zero, mesmo com saldo negativo', () => {
    const scale = trendScale([200000, -200000]);
    const points = balanceLinePoints([month(200000), month(-200000)], scale);

    const { line, area } = balanceLinePaths(points, scale);

    expect(line).toBe('M25 0 L75 100');
    expect(area).toBe('M25 0 L75 100 L75 50 L25 50 Z');
  });

  it('sem saldo, não há linha', () => {
    expect(balanceLinePaths([], trendScale([]))).toEqual({ line: '', area: '' });
  });
});
