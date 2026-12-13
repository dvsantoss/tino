import { describe, expect, it } from 'vitest';

import {
  isMonthKey,
  lastMonths,
  monthEnd,
  monthKeyToDate,
  monthPeriod,
  monthStart,
  previousMonth,
  monthWindowEnd,
  shiftMonthKey,
  toMonthKey,
} from './periods.ts';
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

  it.each(['2026-11', '2026-01', '2026-12', '0001-01'])('aceita o mês %s', (text) => {
    expect(isMonthKey(text)).toBe(true);
  });

  it.each(['2026-13', '2026-00', '2026-1', '26-11', '2026-11-01', '2026/11', ''])(
    'recusa o mês "%s"',
    (text) => {
      expect(isMonthKey(text)).toBe(false);
    },
  );

  it('converte entre data e mês', () => {
    expect(toMonthKey('2026-11-22')).toBe('2026-11');
    expect(monthKeyToDate('2026-11')).toBe('2026-11-01');
  });

  it('anda meses atravessando a virada do ano', () => {
    expect(shiftMonthKey('2026-11', 1)).toBe('2026-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 11)).toBe('2027-11');
  });
});

describe('fim da janela de meses', () => {
  it('termina no mês atual quando o escolhido está dentro dela', () => {
    expect(monthWindowEnd('2026-11', '2026-11', 12)).toBe('2026-11');
    expect(monthWindowEnd('2026-03', '2026-11', 12)).toBe('2026-11');
    expect(monthWindowEnd('2025-12', '2026-11', 12)).toBe('2026-11');
  });

  it('anda o mínimo para incluir um mês futuro ou antigo demais', () => {
    expect(monthWindowEnd('2027-02', '2026-11', 12)).toBe('2027-02');
    expect(monthWindowEnd('2025-11', '2026-11', 12)).toBe('2026-10');
    expect(monthWindowEnd('2026-03', '2026-11', 6)).toBe('2026-08');
  });
});
