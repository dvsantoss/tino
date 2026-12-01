import { describe, expect, it } from 'vitest';

import type { NetWorthPoint } from '@/domains/accounts/services/accounts';
import {
  nearestPointIndex,
  netWorthChartCoordinates,
  netWorthChartPaths,
  netWorthMonthLabels,
  netWorthVariation,
} from '@/domains/accounts/utils/net-worth-chart';

const points = (amounts: number[]): NetWorthPoint[] =>
  amounts.map((amount, index) => ({
    amount,
    date: `2026-${String(index + 1).padStart(2, '0')}-28`,
  }));

describe('netWorthChartPaths', () => {
  it('espalha os pontos de 0 a 600 em x, com o maior em y=10 e o menor em y=190', () => {
    expect(netWorthChartPaths(points([0, 10, 20])).line).toBe('M0 190 L300 100 L600 10');
  });

  it('fecha a área até a base do gráfico', () => {
    expect(netWorthChartPaths(points([0, 10])).area).toBe('M0 190 L600 10 L600 200 L0 200 Z');
  });

  it('série constante vira reta em y=100', () => {
    expect(netWorthChartPaths(points([500, 500, 500])).line).toBe('M0 100 L300 100 L600 100');
  });

  it('usa a escala da própria série, também com valores negativos e que cruzam o zero', () => {
    expect(netWorthChartPaths(points([-300, -100])).line).toBe('M0 190 L600 10');
    expect(netWorthChartPaths(points([-100, 0, 100])).line).toBe('M0 190 L300 100 L600 10');
  });

  it('com 12 pontos, o último fica em x=600', () => {
    const { line } = netWorthChartPaths(points(Array.from({ length: 12 }, (_, i) => i)));

    expect(line.startsWith('M0 190')).toBe(true);
    expect(line.endsWith('L600 10')).toBe(true);
  });

  it('sem pontos, não desenha nada', () => {
    expect(netWorthChartPaths([])).toEqual({ line: '', area: '' });
  });
});

describe('netWorthVariation', () => {
  it('sobe: hoje maior que o primeiro ponto', () => {
    expect(netWorthVariation(points([920000, 1000000, 1714565]))).toEqual({
      direction: 'up',
      amount: 794565,
    });
  });

  it('cai: devolve o valor sem sinal', () => {
    expect(netWorthVariation(points([5000, 9000, 3800]))).toEqual({
      direction: 'down',
      amount: 1200,
    });
  });

  it('zero é sem variação, mesmo com oscilação no meio', () => {
    expect(netWorthVariation(points([100, 900, 100]))).toEqual({ direction: 'flat', amount: 0 });
  });

  it('de negativo para menos negativo é alta', () => {
    expect(netWorthVariation(points([-500, -100]))).toEqual({ direction: 'up', amount: 400 });
  });

  it('sem pontos, é sem variação', () => {
    expect(netWorthVariation([])).toEqual({ direction: 'flat', amount: 0 });
  });
});

describe('netWorthMonthLabels', () => {
  it('abrevia o mês de cada ponto em minúsculas', () => {
    expect(netWorthMonthLabels(points([1, 2, 3]))).toEqual(['jan', 'fev', 'mar']);
  });
});

describe('netWorthChartCoordinates', () => {
  it('dá o x e o y de cada ponto, o maior em y=10 e o menor em y=190', () => {
    expect(netWorthChartCoordinates(points([0, 10, 20]))).toEqual([
      { x: 0, y: 190 },
      { x: 300, y: 100 },
      { x: 600, y: 10 },
    ]);
  });

  it('série constante fica no meio', () => {
    expect(netWorthChartCoordinates(points([5, 5])).map((c) => c.y)).toEqual([100, 100]);
  });

  it('bate com o caminho da linha', () => {
    const data = points([3, 9, 4, 12]);
    const fromCoordinates = netWorthChartCoordinates(data)
      .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`)
      .join(' ');

    expect(netWorthChartPaths(data).line).toBe(fromCoordinates);
  });
});

describe('nearestPointIndex', () => {
  it('escolhe o ponto mais próximo entre 12 pontos em 1100px', () => {
    expect(nearestPointIndex(0, 1100, 12)).toBe(0);
    expect(nearestPointIndex(540, 1100, 12)).toBe(5);
    expect(nearestPointIndex(560, 1100, 12)).toBe(6);
    expect(nearestPointIndex(1100, 1100, 12)).toBe(11);
  });

  it('limita às pontas quando o mouse sai do intervalo', () => {
    expect(nearestPointIndex(-50, 1100, 12)).toBe(0);
    expect(nearestPointIndex(2000, 1100, 12)).toBe(11);
  });

  it('com 1 ponto ou largura zero, devolve 0', () => {
    expect(nearestPointIndex(10, 100, 1)).toBe(0);
    expect(nearestPointIndex(10, 0, 12)).toBe(0);
  });
});
