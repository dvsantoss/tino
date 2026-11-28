import { describe, expect, it } from 'vitest';

import { lastMonths, monthEnd, monthPeriod, monthStart, previousMonth } from './periods.ts';
import { TIME_ZONES, useTimeZone } from './testing/time-zones.ts';

describe.each(TIME_ZONES)('períodos com a máquina em %s', (timeZone) => {
  useTimeZone(timeZone);

  it('começa o mês no dia 1', () => {
    expect(monthStart('2026-11-22')).toBe('2026-11-01');
    expect(monthStart('2026-11-01')).toBe('2026-11-01');
  });

  it.each([
    ['2026-02-10', '2026-02-28'],
    ['2028-02-10', '2028-02-29'],
    ['2026-11-22', '2026-11-30'],
    ['2026-12-01', '2026-12-31'],
  ])('o mês de %s termina em %s', (date, end) => {
    expect(monthEnd(date)).toBe(end);
  });

  it('monta o mês inteiro', () => {
    expect(monthPeriod('2026-11-22')).toEqual({ start: '2026-11-01', end: '2026-11-30' });
  });

  it('o mês anterior atravessa a virada do ano', () => {
    expect(previousMonth('2026-11-22')).toEqual({ start: '2026-10-01', end: '2026-10-31' });
    expect(previousMonth('2026-01-15')).toEqual({ start: '2025-12-01', end: '2025-12-31' });
    expect(previousMonth('2026-03-31')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
  });

  it('os últimos 12 meses vão de dezembro a novembro, terminando no mês atual', () => {
    const { months, period } = lastMonths(12, '2026-11-22');

    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ start: '2025-12-01', end: '2025-12-31' });
    expect(months[1]).toEqual({ start: '2026-01-01', end: '2026-01-31' });
    expect(months[2]).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(months[11]).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(period).toEqual({ start: '2025-12-01', end: '2026-11-30' });
  });

  it('o último 1 mês é o próprio mês', () => {
    expect(lastMonths(1, '2026-11-22')).toEqual({
      months: [{ start: '2026-11-01', end: '2026-11-30' }],
      period: { start: '2026-11-01', end: '2026-11-30' },
    });
  });

  it.each([0, -1, 1.5])('recusa %d meses', (count) => {
    expect(() => lastMonths(count, '2026-11-22')).toThrow(RangeError);
  });
});
