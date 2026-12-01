import { describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  dayOfWeek,
  daysInMonth,
  diffInDays,
  fromDbDate,
  isIsoDate,
  makeIsoDate,
  parseIsoDate,
  toDbDate,
  today,
} from './dates.ts';
import { TIME_ZONES, useTimeZone } from './testing/time-zones.ts';

describe.each(TIME_ZONES)('datas com a máquina em %s', (timeZone) => {
  useTimeZone(timeZone);

  it('a máquina está mesmo no fuso do teste', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(timeZone);
  });

  describe('isIsoDate', () => {
    it.each(['2026-11-22', '2026-01-31', '2028-02-29', '2000-02-29', '2026-12-31'])(
      'aceita %s',
      (text) => {
        expect(isIsoDate(text)).toBe(true);
      },
    );

    it.each([
      '2026-02-30',
      '2026-02-29',
      '1900-02-29',
      '2026-04-31',
      '2026-13-01',
      '2026-00-10',
      '2026-11-00',
      '2026-11-5',
      '22/11/2026',
      '2026-11-22T00:00:00Z',
      ' 2026-11-22',
      '',
    ])('recusa %j', (text) => {
      expect(isIsoDate(text)).toBe(false);
    });
  });

  it('separa e monta ano, mês e dia', () => {
    expect(parseIsoDate('2026-01-05')).toEqual({ year: 2026, month: 1, day: 5 });
    expect(makeIsoDate(2026, 1, 5)).toBe('2026-01-05');
    expect(() => parseIsoDate('2026-02-30')).toThrow(RangeError);
    expect(() => makeIsoDate(2026, 2, 30)).toThrow(RangeError);
  });

  it('conta os dias do mês, com fevereiro bissexto', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
    expect(() => daysInMonth(2026, 13)).toThrow(RangeError);
  });

  it('converte de e para o Date do banco sem deslocar o dia', () => {
    const value = toDbDate('2026-11-22');
    expect(value.toISOString()).toBe('2026-11-22T00:00:00.000Z');
    expect(fromDbDate(value)).toBe('2026-11-22');
    expect(fromDbDate(toDbDate('2026-01-01'))).toBe('2026-01-01');
    expect(() => toDbDate('2026-02-30')).toThrow(RangeError);
    expect(() => fromDbDate(new Date(Number.NaN))).toThrow(RangeError);
  });

  describe('today', () => {
    it('às 22h de 30/11 em São Paulo, ainda é 30/11 (já é 01/12 em UTC)', () => {
      expect(today(new Date('2026-12-01T01:00:00.000Z'))).toBe('2026-11-30');
    });

    it('à 00h30 de 01/12 em São Paulo, já é 01/12', () => {
      expect(today(new Date('2026-12-01T03:30:00.000Z'))).toBe('2026-12-01');
    });

    it('na virada do ano, segue São Paulo', () => {
      expect(today(new Date('2027-01-01T02:59:59.000Z'))).toBe('2026-12-31');
      expect(today(new Date('2027-01-01T03:00:00.000Z'))).toBe('2027-01-01');
    });
  });

  describe('addMonths', () => {
    it.each([
      ['2026-11-22', 1, '2026-12-22'],
      ['2026-12-15', 1, '2027-01-15'],
      ['2026-01-15', -1, '2025-12-15'],
      ['2026-11-22', -11, '2025-12-22'],
      ['2026-11-22', 0, '2026-11-22'],
      ['2026-01-31', 1, '2026-02-28'],
      ['2028-01-31', 1, '2028-02-29'],
      ['2026-03-31', -1, '2026-02-28'],
      ['2026-05-31', 1, '2026-06-30'],
      ['2026-11-22', 24, '2028-11-22'],
    ])('%s %+d meses → %s', (date, offset, expected) => {
      expect(addMonths(date, offset)).toBe(expected);
    });

    it('recusa deslocamento não inteiro', () => {
      expect(() => addMonths('2026-11-22', 1.5)).toThrow(RangeError);
    });
  });

  describe('addDays', () => {
    it.each([
      ['2026-12-01', -1, '2026-11-30'],
      ['2026-11-30', 1, '2026-12-01'],
      ['2026-12-31', 1, '2027-01-01'],
      ['2027-01-01', -1, '2026-12-31'],
      ['2028-02-28', 1, '2028-02-29'],
      ['2026-02-28', 1, '2026-03-01'],
      ['2026-11-22', 0, '2026-11-22'],
      ['2026-11-22', 30, '2026-12-22'],
    ])('%s %+d dias → %s', (date, offset, expected) => {
      expect(addDays(date, offset)).toBe(expected);
    });

    it('recusa deslocamento não inteiro', () => {
      expect(() => addDays('2026-11-22', 0.5)).toThrow(RangeError);
    });
  });

  describe('diffInDays', () => {
    it.each([
      ['2026-11-22', '2026-11-22', 0],
      ['2026-11-22', '2026-11-23', 1],
      ['2026-11-28', '2026-12-02', 4],
      ['2026-12-30', '2027-01-02', 3],
      ['2028-02-28', '2028-03-01', 2],
      ['2026-02-28', '2026-03-01', 1],
      ['2026-11-28', '2026-11-22', -6],
      ['2026-01-01', '2027-01-01', 365],
    ])('de %s até %s → %i', (from, to, expected) => {
      expect(diffInDays(from, to)).toBe(expected);
    });

    it('recusa data inválida', () => {
      expect(() => diffInDays('2026-02-30', '2026-03-01')).toThrow(RangeError);
    });
  });

  it('calcula o dia da semana pelo calendário', () => {
    // 2026-11-22 é domingo; 2026-11-21, sábado
    expect(dayOfWeek('2026-11-22')).toBe(0);
    expect(dayOfWeek('2026-11-21')).toBe(6);
    expect(dayOfWeek('2026-11-23')).toBe(1);
  });
});
