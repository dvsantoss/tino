import { addDays, daysInMonth, type IsoDate } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import type { DashboardDaily } from '@/domains/dashboard/services/dashboard';
import {
  buildSpendingCalendar,
  dayLabel,
  dayTooltip,
  intensityLevels,
  type CalendarDay,
} from '@/domains/dashboard/utils/spending-calendar';

// Exemplo do artboard: novembro de 2026, hoje 22/11
const ARTBOARD = [
  6490, 3250, 11800, 4580, 165000, 8990, 21040, 0, 5670, 18600, 7430, 14250, 3890, 26500, 0, 9860,
  5420, 29800, 12170, 17640, 52000, 6860,
];

function daily(month: string, today: IsoDate, amounts: number[] = []): DashboardDaily {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const first = `${month}-01`;
  const days = Array.from({ length: daysInMonth(year, monthNumber) }, (_, index) => ({
    date: addDays(first, index),
    amount: amounts[index] ?? 0,
  }));
  return { month, today, days, peak: null };
}

const NBSP = ' ';

describe('buildSpendingCalendar · semanas', () => {
  it('novembro de 2026: começa no domingo e ocupa 5 linhas', () => {
    const { weeks } = buildSpendingCalendar(daily('2026-11', '2026-11-22'));

    expect(weeks).toHaveLength(5);
    expect(weeks[0]![0]!.day).toBe(1);
    expect(weeks[4]!.map((cell) => cell?.day ?? null)).toEqual([
      29,
      30,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('fevereiro de 2026 cabe em 4 linhas exatas', () => {
    const { weeks } = buildSpendingCalendar(daily('2026-02', '2026-11-22'));

    expect(weeks).toHaveLength(4);
    expect(weeks.flat().every((cell) => cell !== null)).toBe(true);
  });

  it('agosto de 2026: o dia 1 cai no sábado e o mês ocupa 6 linhas', () => {
    const { weeks } = buildSpendingCalendar(daily('2026-08', '2026-11-22'));

    expect(weeks).toHaveLength(6);
    expect(weeks[0]!.slice(0, 6)).toEqual([null, null, null, null, null, null]);
    expect(weeks[0]![6]!.day).toBe(1);
    expect(weeks[5]![1]!.day).toBe(31);
  });
});

describe('intensityLevels', () => {
  it('distribui os dias com gasto em 4 tons pela posição; zero fica sem tom', () => {
    expect(intensityLevels([0, 100, 200, 300, 400, 500, 600, 700, 800])).toEqual([
      0, 1, 1, 2, 2, 3, 3, 4, 4,
    ]);
  });

  it('o maior dia fica no tom mais escuro, mesmo muito acima dos outros', () => {
    const levels = intensityLevels(ARTBOARD);

    expect(levels[4]).toBe(4);
    expect(levels[7]).toBe(0);
    expect(new Set(levels)).toEqual(new Set([0, 1, 2, 3, 4]));
  });

  it('valores iguais têm o mesmo tom', () => {
    expect(intensityLevels([300, 300, 300, 100])).toEqual([4, 4, 4, 1]);
  });

  it('um dia só com gasto fica no tom 4', () => {
    expect(intensityLevels([0, 5000, 0])).toEqual([0, 4, 0]);
  });
});

describe('buildSpendingCalendar · dias e média', () => {
  it('dias depois de hoje são futuros e sem tom, mesmo com despesa lançada', () => {
    const amounts = [...ARTBOARD, 9990];
    const { weeks } = buildSpendingCalendar(daily('2026-11', '2026-11-22', amounts));
    const cells = weeks.flat().filter((cell): cell is CalendarDay => cell !== null);

    expect(cells[21]).toMatchObject({ day: 22, phase: 'past', level: 2 });
    expect(cells[22]).toMatchObject({ day: 23, phase: 'future', amount: 9990, level: null });
    expect(cells[4]).toMatchObject({ day: 5, level: 4 });
  });

  it('mês atual: média do gasto até hoje pelos dias até hoje', () => {
    const calendar = buildSpendingCalendar(daily('2026-11', '2026-11-22', ARTBOARD));

    // R$ 4.312,40 ÷ 22 dias
    expect(calendar.average).toBe(19602);
    expect(calendar.hasExpense).toBe(true);
  });

  it('mês passado: média pelos dias do mês', () => {
    const calendar = buildSpendingCalendar(daily('2026-10', '2026-11-22', [31000]));

    expect(calendar.average).toBe(1000);
  });

  it('mês futuro: sem média, mesmo com despesa lançada', () => {
    const calendar = buildSpendingCalendar(daily('2026-12', '2026-11-22', [5000]));

    expect(calendar.average).toBeNull();
    expect(calendar.hasExpense).toBe(true);
    expect(calendar.weeks.flat().every((cell) => !cell || cell.phase === 'future')).toBe(true);
  });

  it('mês sem despesa: média zero e nenhum tom', () => {
    const calendar = buildSpendingCalendar(daily('2026-11', '2026-11-22'));

    expect(calendar.average).toBe(0);
    expect(calendar.hasExpense).toBe(false);
  });
});

describe('dayTooltip e dayLabel', () => {
  const day = (overrides: Partial<CalendarDay>): CalendarDay => ({
    date: '2026-11-05',
    day: 5,
    phase: 'past',
    amount: 165000,
    level: 4,
    ...overrides,
  });

  it('dia passado com gasto', () => {
    expect(dayTooltip(day({}))).toBe(`05/11 · R$${NBSP}1.650,00`);
    expect(dayLabel(day({}))).toBe(`5 de novembro, R$${NBSP}1.650,00`);
  });

  it('dia passado sem gasto', () => {
    const empty = day({ date: '2026-11-01', day: 1, amount: 0, level: 0 });

    expect(dayTooltip(empty)).toBe('01/11 · sem gastos');
    expect(dayLabel(empty)).toBe('1º de novembro, sem gastos');
  });

  it('dia futuro, com e sem despesa lançada', () => {
    const planned = day({
      date: '2026-11-23',
      day: 23,
      phase: 'future',
      amount: 9990,
      level: null,
    });
    const empty = day({ date: '2026-11-24', day: 24, phase: 'future', amount: 0, level: null });

    expect(dayTooltip(planned)).toBe(`23/11 · R$${NBSP}99,90 previsto`);
    expect(dayTooltip(empty)).toBe('24/11 · ainda vai chegar');
    expect(dayLabel(empty)).toBe('24 de novembro, ainda vai chegar');
  });
});
