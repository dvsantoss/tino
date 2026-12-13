import { shiftMonthKey } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { columnAt, monthAxisLabel, visibleMonths } from '@/domains/dashboard/utils/trend-months';

describe('meses do gráfico', () => {
  const months = Array.from({ length: 12 }, (_, index) => ({
    month: shiftMonthKey('2026-11', index - 11),
  }));
  const keys = (list: { month: string }[]) => list.map((item) => item.month);

  it('12 no desktop e, no celular, os 6 até o mês atual', () => {
    expect(visibleMonths(months, true, '2026-03', '2026-11')).toHaveLength(12);
    expect(keys(visibleMonths(months, false, '2026-09', '2026-11'))).toEqual([
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
    ]);
  });

  it('no celular, anda o mínimo para incluir um mês escolhido mais antigo', () => {
    expect(keys(visibleMonths(months, false, '2026-02', '2026-11'))).toEqual([
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
    ]);
  });

  it('só o mês destacado do desktop leva o ano', () => {
    expect(monthAxisLabel('2026-11', true, true)).toBe('nov 26');
    expect(monthAxisLabel('2025-12', false, true)).toBe('dez');
    expect(monthAxisLabel('2026-11', true, false)).toBe('nov');
  });
});

describe('coluna sob o ponteiro', () => {
  it('divide a largura em colunas iguais e não sai das pontas', () => {
    expect(columnAt(0, 1200, 12)).toBe(0);
    expect(columnAt(150, 1200, 12)).toBe(1);
    expect(columnAt(1199, 1200, 12)).toBe(11);
    expect(columnAt(-5, 1200, 12)).toBe(0);
    expect(columnAt(5000, 1200, 12)).toBe(11);
  });
});
