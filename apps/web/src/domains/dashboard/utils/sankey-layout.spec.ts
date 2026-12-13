import { describe, expect, it } from 'vitest';

import type { FlowNode, MoneyFlow } from '@/domains/dashboard/utils/money-flow';
import { bandPath, layoutSankey, MIDDLE_HEIGHT } from '@/domains/dashboard/utils/sankey-layout';

const node = (label: string, amount: number, kind: FlowNode['kind'] = 'category'): FlowNode => ({
  id: label,
  kind,
  label,
  amount,
  color: null,
  categoryIds: [label],
});

// Exemplo do artboard já agrupado (centavos)
const ARTBOARD: MoneyFlow = {
  sources: [node('Salário', 580000), node('Freelas', 105000)],
  destinations: [
    node('Moradia', 165000),
    node('Alimentação', 102040),
    node('Transporte', 48600),
    node('Lazer', 41200),
    node('Saúde, outros e assinaturas', 74400, 'group'),
    node('Sobrou', 253760, 'leftover'),
  ],
  total: 685000,
  income: 685000,
  expense: 431240,
};

const sumHeights = (bars: { height: number }[]) =>
  bars.reduce((total, bar) => total + bar.height, 0);
const texts = (layout: ReturnType<typeof layoutSankey>) => layout.labels.map((label) => label.text);

describe('layoutSankey', () => {
  it('reproduz as medidas do artboard em 900px', () => {
    const layout = layoutSankey(ARTBOARD, 900);

    expect(layout).toMatchObject({ width: 900, height: 300 });
    expect(layout.middle).toEqual({ x: 330, y: 25, width: 8, height: 250 });
    expect(layout.sources.map((bar) => [bar.x, bar.y])).toEqual([
      [0, 15],
      [0, 246.7],
    ]);
    expect(layout.destinations[0]).toMatchObject({ x: 892, y: 0 });
    const last = layout.destinations.at(-1)!;
    expect(last.y + last.height).toBeCloseTo(300, 0);
  });

  it('usa a mesma escala nas colunas: cada uma soma a altura do meio', () => {
    const layout = layoutSankey(ARTBOARD, 900);

    expect(sumHeights(layout.sources)).toBeCloseTo(MIDDLE_HEIGHT, 0);
    expect(sumHeights(layout.destinations)).toBeCloseTo(MIDDLE_HEIGHT, 0);
    expect(layout.destinations[0]!.height).toBeCloseTo((165000 / 685000) * 250, 1);
  });

  it('a largura muda só as posições horizontais', () => {
    const wide = layoutSankey(ARTBOARD, 900);
    const narrow = layoutSankey(ARTBOARD, 600);

    expect(narrow.middle.x).toBe(220);
    expect(narrow.destinations[0]!.x).toBe(592);
    expect(narrow.height).toBe(wide.height);
    expect(narrow.destinations.map((bar) => bar.height)).toEqual(
      wide.destinations.map((bar) => bar.height),
    );
  });

  it('dá pelo menos 1px a um valor pequeno', () => {
    const flow: MoneyFlow = {
      ...ARTBOARD,
      destinations: [node('Moradia', 1), node('Sobrou', 684999, 'leftover')],
    };

    expect(layoutSankey(flow, 900).destinations[0]!.height).toBe(1);
  });

  it('liga as fontes ao meio e o meio aos destinos com uma faixa por nó', () => {
    const layout = layoutSankey(ARTBOARD, 900);

    expect(layout.leftBands).toHaveLength(2);
    expect(layout.rightBands).toHaveLength(6);
    expect(layout.leftBands[0]!.path).toBe(
      bandPath(8, 15, 15 + (580000 / 685000) * 250, 330, 25, 25 + (580000 / 685000) * 250),
    );
    expect(layout.rightBands[0]!.path.startsWith('M338 25C')).toBe(true);
    // Moradia: do topo do meio (25) ao topo do destino (0), no meio do caminho entre 338 e 892
    expect(layout.rightBands[0]!.anchor).toEqual({
      x: 615,
      y: Math.round((12.5 + (165000 / 685000) * 125) * 10) / 10,
    });
  });

  it('escreve fonte grossa em duas linhas, fonte fina em uma e valores em reais inteiros', () => {
    const layout = layoutSankey(ARTBOARD, 900);

    expect(texts(layout)).toEqual([
      'Salário',
      'R$ 5.800',
      'Freelas · R$ 1.050',
      'Entradas',
      'R$ 6.850',
      'Moradia · R$ 1.650',
      'Alimentação · R$ 1.020',
      'Transporte · R$ 486',
      'Lazer · R$ 412',
      'Saúde, outros e assinaturas · R$ 744',
      'Sobrou · R$ 2.538',
    ]);
    expect(layout.labels.find((label) => label.text === 'Salário')).toMatchObject({
      x: 18,
      y: 118.9,
      tone: 'ink',
      size: 14,
    });
    expect(layout.labels.find((label) => label.text === 'Entradas')).toMatchObject({
      x: 350,
      y: 146,
    });
    expect(layout.labels.at(-1)).toMatchObject({
      side: 'destination',
      node: { label: 'Sobrou' },
      x: 876,
      anchor: 'end',
      size: 13,
    });
    expect(layout.labels[3]).toMatchObject({ side: 'middle', node: null });
    expect(layout.labels[1]).toMatchObject({ side: 'source', node: { label: 'Salário' } });
  });

  it('afasta os rótulos de destinos finos e os mantém dentro do desenho', () => {
    const flow: MoneyFlow = {
      ...ARTBOARD,
      destinations: [
        node('Sobrou', 680000, 'leftover'),
        node('A', 1000),
        node('B', 1000),
        node('C', 1000),
        node('D', 1000),
        node('E', 1000),
      ],
    };

    const layout = layoutSankey(flow, 900);
    const ys = layout.labels.filter((label) => label.anchor === 'end').map((label) => label.y);

    for (let index = 1; index < ys.length; index++) {
      expect(ys[index]! - ys[index - 1]!).toBeGreaterThanOrEqual(16);
    }
    expect(Math.max(...ys)).toBeLessThanOrEqual(layout.height - 4);
  });
});

describe('bandPath', () => {
  it('desenha as duas curvas com os controles no meio do caminho', () => {
    expect(bandPath(0, 10, 20, 100, 30, 40)).toBe(
      'M0 10C50 10,50 30,100 30L100 40C50 40,50 20,0 20Z',
    );
  });
});
