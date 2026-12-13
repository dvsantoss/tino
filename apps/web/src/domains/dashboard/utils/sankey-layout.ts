import { formatBRL } from '@repo/shared';

import type { FlowNode, MoneyFlow } from '@/domains/dashboard/utils/money-flow';

export type SankeyBar = { x: number; y: number; width: number; height: number };

export type SankeyNodeBar = SankeyBar & { node: FlowNode };

// anchor: centro da faixa no meio do caminho, onde o cartão do hover aparece
export type SankeyBand = { node: FlowNode; path: string; anchor: { x: number; y: number } };

export type SankeySide = 'source' | 'middle' | 'destination';

// node null = a barra do meio ("Entradas")
export type SankeyLabel = {
  side: SankeySide;
  node: FlowNode | null;
  x: number;
  y: number;
  text: string;
  anchor: 'start' | 'end';
  tone: 'ink' | 'muted';
  size: 13 | 14;
};

export type SankeyLayout = {
  width: number;
  height: number;
  sources: SankeyNodeBar[];
  middle: SankeyBar;
  destinations: SankeyNodeBar[];
  leftBands: SankeyBand[];
  rightBands: SankeyBand[];
  labels: SankeyLabel[];
};

// Medidas do artboard (900 × 300)
export const BAR_WIDTH = 8;
export const MIDDLE_HEIGHT = 250;
export const SOURCE_GAP = 20;
export const DESTINATION_GAP = 10;
const MIDDLE_POSITION = 330 / 900;
const MIN_BAR_HEIGHT = 1;
const SOURCE_LABEL_INSET = 10;
const DESTINATION_LABEL_INSET = 24;
const MIDDLE_LABEL_INSET = 20;
// Barra de fonte a partir desta altura leva nome e valor em duas linhas
const TWO_LINE_MIN_HEIGHT = 40;
const LINE_HEIGHT = 18;
const MIN_LABEL_DISTANCE = 16;
const LABEL_TOP = 13;
const LABEL_BOTTOM = 4;

const round = (value: number) => Math.round(value * 10) / 10;

// Teto dos rótulos arredondado para baixo, para o arredondamento final não passar do fim
const labelBottom = (height: number) => Math.floor((height - LABEL_BOTTOM) * 10) / 10;

export const flowValue = (cents: number) => formatBRL(cents, { withCents: false });

// A faixa curva do artboard: de [top0, bottom0] em x0 até [top1, bottom1] em x1
export function bandPath(
  x0: number,
  top0: number,
  bottom0: number,
  x1: number,
  top1: number,
  bottom1: number,
): string {
  const xm = round((x0 + x1) / 2);
  const [a0, b0, a1, b1] = [top0, bottom0, top1, bottom1].map(round);
  return (
    `M${x0} ${a0}C${xm} ${a0},${xm} ${a1},${x1} ${a1}` +
    `L${x1} ${b1}C${xm} ${b1},${xm} ${b0},${x0} ${b0}Z`
  );
}

function bandAnchor(x0: number, top0: number, x1: number, top1: number, height: number) {
  return { x: round((x0 + x1) / 2), y: round((top0 + top1) / 2 + height / 2) };
}

// Empurra para baixo os blocos que ficariam perto demais e, se passar do fim, sobe a pilha
function spreadLabels(starts: number[], spans: number[], minY: number, maxY: number): number[] {
  const result = [...starts];
  for (let index = 1; index < result.length; index++) {
    const previousEnd = result[index - 1]! + spans[index - 1]!;
    result[index] = Math.max(result[index]!, previousEnd + MIN_LABEL_DISTANCE);
  }
  const last = result.length - 1;
  if (last < 0 || result[last]! + spans[last]! <= maxY) return result;
  result[last] = maxY - spans[last]!;
  for (let index = last - 1; index >= 0; index--) {
    const limit = result[index + 1]! - MIN_LABEL_DISTANCE - spans[index]!;
    result[index] = Math.min(result[index]!, limit);
  }
  // Sem espaço para todos: a pilha fica a partir do topo
  const underflow = minY - result[0]!;
  return underflow > 0 ? result.map((y) => y + underflow) : result;
}

function stack(nodes: FlowNode[], scale: number, gap: number) {
  let y = 0;
  return nodes.map((node) => {
    const height = Math.max(node.amount * scale, MIN_BAR_HEIGHT);
    const item = { node, y, height };
    y += height + gap;
    return item;
  });
}

const columnHeight = (items: { y: number; height: number }[]) =>
  items.length ? items.at(-1)!.y + items.at(-1)!.height : 0;

export function layoutSankey(flow: MoneyFlow, width: number): SankeyLayout {
  const scale = MIDDLE_HEIGHT / flow.total;
  const sourceStack = stack(flow.sources, scale, SOURCE_GAP);
  const destinationStack = stack(flow.destinations, scale, DESTINATION_GAP);
  const sourceHeights = sourceStack.reduce((total, item) => total + item.height, 0);
  const destinationHeights = destinationStack.reduce((total, item) => total + item.height, 0);
  const middleHeight = Math.max(sourceHeights, destinationHeights);

  const height = Math.max(columnHeight(sourceStack), columnHeight(destinationStack), middleHeight);
  const sourceTop = (height - columnHeight(sourceStack)) / 2;
  const destinationTop = (height - columnHeight(destinationStack)) / 2;
  const middleTop = (height - middleHeight) / 2;

  const middleX = Math.round(width * MIDDLE_POSITION);
  const destinationX = width - BAR_WIDTH;

  const sources = sourceStack.map(({ node, y, height: barHeight }) => ({
    node,
    x: 0,
    y: round(sourceTop + y),
    width: BAR_WIDTH,
    height: round(barHeight),
  }));
  const destinations = destinationStack.map(({ node, y, height: barHeight }) => ({
    node,
    x: destinationX,
    y: round(destinationTop + y),
    width: BAR_WIDTH,
    height: round(barHeight),
  }));
  const middle = { x: middleX, y: round(middleTop), width: BAR_WIDTH, height: round(middleHeight) };

  let leftY = middleTop;
  const leftBands = sourceStack.map(({ node, y, height: barHeight }) => {
    const top = sourceTop + y;
    const path = bandPath(BAR_WIDTH, top, top + barHeight, middleX, leftY, leftY + barHeight);
    const anchor = bandAnchor(BAR_WIDTH, top, middleX, leftY, barHeight);
    leftY += barHeight;
    return { node, path, anchor };
  });
  let rightY = middleTop;
  const rightBands = destinationStack.map(({ node, y, height: barHeight }) => {
    const top = destinationTop + y;
    const path = bandPath(
      middleX + BAR_WIDTH,
      rightY,
      rightY + barHeight,
      destinationX,
      top,
      top + barHeight,
    );
    const anchor = bandAnchor(middleX + BAR_WIDTH, rightY, destinationX, top, barHeight);
    rightY += barHeight;
    return { node, path, anchor };
  });

  return {
    width,
    height,
    sources,
    middle,
    destinations,
    leftBands,
    rightBands,
    labels: [
      ...sourceLabels(sources, height),
      ...middleLabels(middle, flow.total),
      ...destinationLabels(destinations, width, height),
    ],
  };
}

function sourceLabels(sources: SankeyNodeBar[], height: number): SankeyLabel[] {
  const twoLines = sources.map((bar) => bar.height >= TWO_LINE_MIN_HEIGHT);
  // Duas linhas: a primeira fica um pouco acima do centro; uma linha: centralizada
  const starts = sources.map((bar, index) =>
    twoLines[index] ? bar.y + bar.height / 2 - 2 : bar.y + bar.height / 2 + 5,
  );
  const spans = twoLines.map((two) => (two ? LINE_HEIGHT : 0));
  const ys = spreadLabels(starts, spans, LABEL_TOP, labelBottom(height));
  const x = BAR_WIDTH + SOURCE_LABEL_INSET;

  return sources.flatMap(({ node }, index): SankeyLabel[] => {
    const source = { side: 'source' as const, node };
    const y = round(ys[index]!);
    const value = flowValue(node.amount);
    if (!twoLines[index]) {
      return [
        {
          ...source,
          x,
          y,
          text: `${node.label} · ${value}`,
          anchor: 'start',
          tone: 'ink',
          size: 14,
        },
      ];
    }
    return [
      { ...source, x, y, text: node.label, anchor: 'start', tone: 'ink', size: 14 },
      {
        ...source,
        x,
        y: round(y + LINE_HEIGHT),
        text: value,
        anchor: 'start',
        tone: 'muted',
        size: 13,
      },
    ];
  });
}

function middleLabels(middle: SankeyBar, total: number): SankeyLabel[] {
  const x = middle.x + MIDDLE_LABEL_INSET;
  const center = middle.y + middle.height / 2;
  const target = { side: 'middle' as const, node: null };
  return [
    {
      ...target,
      x,
      y: round(center - 4),
      text: 'Entradas',
      anchor: 'start',
      tone: 'ink',
      size: 14,
    },
    {
      ...target,
      x,
      y: round(center + 14),
      text: flowValue(total),
      anchor: 'start',
      tone: 'muted',
      size: 13,
    },
  ];
}

function destinationLabels(
  destinations: SankeyNodeBar[],
  width: number,
  height: number,
): SankeyLabel[] {
  const starts = destinations.map((bar) => bar.y + bar.height / 2 + 4.5);
  const ys = spreadLabels(
    starts,
    starts.map(() => 0),
    LABEL_TOP,
    labelBottom(height),
  );
  return destinations.map(({ node }, index) => ({
    side: 'destination' as const,
    node,
    x: width - DESTINATION_LABEL_INSET,
    y: round(ys[index]!),
    text: `${node.label} · ${flowValue(node.amount)}`,
    anchor: 'end',
    tone: 'ink',
    size: 13,
  }));
}
