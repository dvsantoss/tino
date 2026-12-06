import { describe, expect, it } from 'vitest';

import { formatDate, type DateFormat } from './date-format.ts';
import { makeIsoDate } from './dates.ts';
import { TIME_ZONES, useTimeZone } from './testing/time-zones.ts';

describe.each(TIME_ZONES)('formatDate com a máquina em %s', (timeZone) => {
  useTimeZone(timeZone);

  it.each<[DateFormat, string, string]>([
    ['numericDayMonth', '21/11', '01/11'],
    ['numeric', '21/11/2026', '01/11/2026'],
    ['shortDayMonth', '21 nov', '1 nov'],
    ['shortDayMonthYear', '21 nov 2026', '1 nov 2026'],
    ['weekday', 'Sábado, 21 nov', 'Domingo, 1 nov'],
    ['shortWeekday', 'Sáb · 21 nov', 'Dom · 1 nov'],
    ['longDay', '21 de novembro', '1º de novembro'],
    ['month', 'novembro', 'novembro'],
    ['monthYear', 'novembro 2026', 'novembro 2026'],
    ['shortMonth', 'nov', 'nov'],
    ['shortMonthYear', 'nov 2026', 'nov 2026'],
  ])('%s: 2026-11-21 → %j e 2026-11-01 → %j', (format, day21, day1) => {
    expect(formatDate('2026-11-21', format)).toBe(day21);
    expect(formatDate('2026-11-01', format)).toBe(day1);
  });

  it('dá o dia da semana certo numa semana inteira', () => {
    // De domingo, 15/11/2026, a sábado, 21/11/2026
    const week = [15, 16, 17, 18, 19, 20, 21].map((day) =>
      formatDate(makeIsoDate(2026, 11, day), 'shortWeekday'),
    );
    expect(week).toEqual([
      'Dom · 15 nov',
      'Seg · 16 nov',
      'Ter · 17 nov',
      'Qua · 18 nov',
      'Qui · 19 nov',
      'Sex · 20 nov',
      'Sáb · 21 nov',
    ]);
  });

  it('nomeia os 12 meses', () => {
    const months = Array.from({ length: 12 }, (_, index) =>
      formatDate(makeIsoDate(2026, index + 1, 1), 'month'),
    );
    expect(months).toEqual([
      'janeiro',
      'fevereiro',
      'março',
      'abril',
      'maio',
      'junho',
      'julho',
      'agosto',
      'setembro',
      'outubro',
      'novembro',
      'dezembro',
    ]);
    expect(formatDate('2026-03-10', 'shortMonth')).toBe('mar');
  });

  it('recusa data inválida', () => {
    expect(() => formatDate('2026-02-30', 'numeric')).toThrow(RangeError);
  });
});
