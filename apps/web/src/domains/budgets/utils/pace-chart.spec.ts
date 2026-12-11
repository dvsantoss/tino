import { describe, expect, it } from 'vitest';

import { buildProgressSummary } from '@/domains/budgets/utils/budget-progress';
import type { BudgetRow } from '@/domains/budgets/utils/budget-rows';
import {
  buildPaceChart,
  nearestDay,
  tickLabel,
  tickStep,
} from '@/domains/budgets/utils/pace-chart';
import { category } from '@/shared/testing/fixtures';

const row = (amount: number, spent: number, committed = 0): BudgetRow => ({
  category: category({ id: 'home', name: 'Moradia' }),
  subtitle: '',
  amount,
  spent,
  committed,
  remaining: amount - spent - committed,
  percent: spent / amount,
  level: 'ok',
  history: [],
});

// Orçado R$ 3.000, gasto R$ 1.500 até 10/11 e R$ 300 comprometidos (100 em 20/11, 200 em 25/11)
const daily = [
  { date: '2026-11-01', amount: 50000 },
  { date: '2026-11-10', amount: 100000 },
  { date: '2026-11-20', amount: 10000 },
  { date: '2026-11-25', amount: 20000 },
];
const rows = [row(300000, 150000, 30000)];
// max = 3.000 × 1,07 = 321000; y(v) = 195 − v / 321000 × 185
const y = (value: number) => Math.round((195 - (value / 321000) * 185) * 10) / 10;

describe('buildPaceChart', () => {
  const summary = buildProgressSummary(rows, { month: '2026-11', today: '2026-11-15' });
  const chart = buildPaceChart({ daily }, summary);

  it('acumula o gasto dia a dia até hoje', () => {
    const points = chart.spent.split(' L');

    expect(points[0]).toBe(`M0 ${y(0)}`);
    expect(points[1]).toBe(`20 ${y(50000)}`);
    expect(points[10]).toBe(`200 ${y(150000)}`);
    expect(points).toHaveLength(16);
    expect(points.at(-1)).toBe(`300 ${y(150000)}`);
    expect(chart.area.endsWith('L300 200 L0 200 Z')).toBe(true);
  });

  it('desenha o comprometido em degraus a partir de hoje até o fim do mês', () => {
    expect(chart.committed).toBe(`M300 ${y(150000)} H400 V${y(160000)} H500 V${y(180000)} H600`);
  });

  it('traça o ritmo ideal, o limite e a linha de hoje', () => {
    expect(chart.ideal).toBe(`M0 ${y(0)} L600 ${y(300000)}`);
    expect(chart.limit).toBe(`M0 ${y(300000)} H600`);
    expect(chart.today).toBe('M300 0 V200');
    expect(chart.limitTop).toBe(`${(y(300000) / 200) * 100}%`);
  });

  it('marca o eixo em milhares, de cima para baixo', () => {
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['3k', '2k', '1k']);
  });

  it('põe as datas de 1º, 8, hoje, 22 e o último dia', () => {
    expect(chart.dates).toEqual([
      { date: '2026-11-01', label: '01/11', isToday: false },
      { date: '2026-11-08', label: '08/11', isToday: false },
      { date: '2026-11-15', label: '15/11', isToday: true },
      { date: '2026-11-22', label: '22/11', isToday: false },
      { date: '2026-11-30', label: '30/11', isToday: false },
    ]);
  });

  it('troca a data fixa vizinha de hoje pela de hoje', () => {
    const near = buildPaceChart(
      { daily },
      buildProgressSummary(rows, { month: '2026-11', today: '2026-11-21' }),
    );

    expect(near.dates.map((date) => date.label)).toEqual([
      '01/11',
      '08/11',
      '15/11',
      '21/11',
      '30/11',
    ]);
  });

  it('tem um ponto por dia: gasto até hoje, gasto + comprometido depois, e o ideal do dia', () => {
    const { points } = chart;

    expect(points).toHaveLength(30);
    expect(points[9]).toEqual({
      day: 10,
      date: '2026-11-10',
      isToday: false,
      kind: 'spent',
      total: 150000,
      ideal: 100000,
      x: 200,
      y: y(150000),
    });
    expect(points[14]).toMatchObject({ day: 15, isToday: true, kind: 'spent', total: 150000 });
    expect(points[24]).toMatchObject({ day: 25, kind: 'committed', total: 180000 });
    expect(points[29]).toMatchObject({ ideal: 300000, x: 600 });
  });

  it('no mês passado desenha o mês todo, sem comprometido nem hoje', () => {
    const past = buildPaceChart(
      { daily },
      buildProgressSummary([row(300000, 180000)], { month: '2026-11', today: '2026-12-11' }),
    );

    expect(past.spent.split(' L')).toHaveLength(31);
    expect(past.committed).toBe('');
    expect(past.today).toBe('');
    expect(past.dates.some((date) => date.isToday)).toBe(false);
  });

  it('no mês futuro, só o comprometido, a partir do zero', () => {
    const future = buildPaceChart(
      { daily: [{ date: '2027-01-05', amount: 165000 }] },
      buildProgressSummary([row(170000, 0, 165000)], { month: '2027-01', today: '2026-12-11' }),
    );

    expect(future.spent).toBe('');
    expect(future.area).toBe('');
    expect(future.committed.startsWith('M0 195 H96.8 V')).toBe(true);
  });
});

describe('nearestDay', () => {
  it.each([
    [0, 1],
    [540, 15],
    [1100, 30],
    [2000, 30],
  ])('a %i px de 1100 px é o dia %i', (offsetX, day) => {
    expect(nearestDay(offsetX, 1100, 30)).toBe(day);
  });

  it('sem largura, fica no dia 1', () => {
    expect(nearestDay(10, 0, 30)).toBe(1);
  });
});

describe('eixo', () => {
  it.each([
    [460000, 100000],
    [321000, 100000],
    [1070, 200],
    [100, 100],
  ])('passo para o máximo %i é %i', (max, step) => {
    expect(tickStep(max)).toBe(step);
  });

  it.each([
    [400000, '4k'],
    [250000, '2,5k'],
    [50000, '500'],
  ])('%i centavos vira %s', (cents, label) => {
    expect(tickLabel(cents)).toBe(label);
  });
});
