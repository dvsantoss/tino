import { describe, expect, it } from 'vitest';

import { axisLabel, toPercent, trendScale } from '@/domains/dashboard/utils/trend-scale';

describe('escala do gráfico', () => {
  it('vai de 0 a 8k com marcas de 2k no exemplo do artboard', () => {
    const scale = trendScale([685000, 431240, 580000, 455000]);

    expect(scale.min).toBe(0);
    expect(scale.max).toBe(800000);
    expect(scale.ticks.map((tick) => tick.label)).toEqual(['8k', '6k', '4k', '2k']);
  });

  it('o topo é redondo e fica acima do maior valor', () => {
    const scale = trendScale([123456]);

    expect(scale.max).toBeGreaterThanOrEqual(123456);
    expect(scale.max % scale.ticks.at(-1)!.value).toBe(0);
  });

  it('com negativo, desce abaixo do zero', () => {
    const scale = trendScale([300000, -150000]);

    expect(scale.min).toBeLessThan(0);
    expect(scale.min).toBeLessThanOrEqual(-150000);
    expect(scale.ticks.some((tick) => tick.value < 0)).toBe(true);
    expect(scale.ticks.some((tick) => tick.value === 0)).toBe(false);
  });

  it('janela zerada tem a escala mínima', () => {
    expect(trendScale([0, 0])).toMatchObject({ min: 0, max: 100000 });
    expect(trendScale([]).ticks.map((tick) => tick.label)).toEqual(['1k', '750', '500', '250']);
  });

  it('posição de 0 a 100 na escala', () => {
    const scale = trendScale([300000, -100000]);

    expect(toPercent(scale.min, scale)).toBe(0);
    expect(toPercent(scale.max, scale)).toBe(100);
  });
});

describe('rótulo do eixo', () => {
  it.each([
    [800000, '8k'],
    [250000, '2,5k'],
    [50000, '500'],
    [120000000, '1,2M'],
    [-200000, '−2k'],
  ])('%i centavos → %s', (cents, label) => {
    expect(axisLabel(cents)).toBe(label);
  });
});
