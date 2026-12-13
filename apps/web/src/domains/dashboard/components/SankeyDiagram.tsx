'use client';

import { formatDate, monthKeyToDate, type MonthKey } from '@repo/shared';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import { flowTooltip, type FlowNode, type MoneyFlow } from '@/domains/dashboard/utils/money-flow';
import {
  flowValue,
  layoutSankey,
  type SankeyBand,
  type SankeyLabel,
  type SankeySide,
} from '@/domains/dashboard/utils/sankey-layout';
import { Money } from '@/shared/components/Money';
import { useElementWidth } from '@/shared/hooks/useElementWidth';
import { cn } from '@/shared/utils/cn';

// Largura do artboard, usada até a primeira medida
const INITIAL_WIDTH = 900;
const BAND_OPACITY = 0.3;
const DIMMED_BAND_OPACITY = 0.15;
const MIDDLE_LABEL = 'Entradas';
const MIDDLE_KEY = 'middle';
// Distância entre o cartão do hover e o ponto da faixa
const TOOLTIP_OFFSET = 8;

type SankeyDiagramProps = {
  flow: MoneyFlow;
  month: MonthKey;
  // Link do extrato de cada parte; null = a barra do meio
  hrefFor: (node: FlowNode | null) => string;
};

const keyOf = (side: SankeySide, node: FlowNode | null) =>
  node ? `${side}:${node.id}` : MIDDLE_KEY;

export function SankeyDiagram({ flow, month, hrefFor }: SankeyDiagramProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>(INITIAL_WIDTH);
  const [active, setActive] = useState<string | null>(null);
  const layout = layoutSankey(flow, width);
  const monthName = formatDate(monthKeyToDate(month), 'month');
  const count = flow.destinations.length;

  const bands = [
    ...layout.leftBands.map((band) => ({ side: 'source' as const, band })),
    ...layout.rightBands.map((band) => ({ side: 'destination' as const, band })),
  ];
  const activeBand = bands.find(({ side, band }) => keyOf(side, band.node) === active);
  const tooltip =
    active === MIDDLE_KEY
      ? {
          text: flowTooltip(null, flow.total),
          x: layout.middle.x + layout.middle.width / 2,
          y: layout.middle.y,
        }
      : activeBand && {
          text: flowTooltip(activeBand.band.node, flow.total),
          ...activeBand.band.anchor,
        };

  // Faixa, barra e rótulo do mesmo nó: passar o cursor ou focar destaca e mostra o cartão
  function hover(key: string) {
    return {
      onMouseEnter: () => setActive(key),
      onMouseLeave: () => setActive((current) => (current === key ? null : current)),
      onFocus: () => setActive(key),
      onBlur: () => setActive((current) => (current === key ? null : current)),
    };
  }

  // Só o rótulo entra no Tab e no leitor de tela; faixa e barra são alvos extras do ponteiro
  function pointerLink(side: SankeySide, node: FlowNode | null, children: ReactNode) {
    return (
      <Link href={hrefFor(node)} tabIndex={-1} aria-hidden {...hover(keyOf(side, node))}>
        {children}
      </Link>
    );
  }

  const isDimmed = (key: string) => active !== null && active !== MIDDLE_KEY && active !== key;

  return (
    <div ref={ref} className="relative min-w-0">
      <svg
        role="group"
        aria-label={`Fluxo de ${monthName}: ${flowValue(flow.total)} de entradas divididos entre ${count} ${count === 1 ? 'destino' : 'destinos'}`}
        width="100%"
        height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="block overflow-visible font-sans"
      >
        {bands.map(({ side, band }) => (
          <g key={keyOf(side, band.node)}>
            {pointerLink(
              side,
              band.node,
              <Band band={band} side={side} dimmed={isDimmed(keyOf(side, band.node))} />,
            )}
          </g>
        ))}
        {layout.sources.map((bar) => (
          <g key={bar.node.id}>
            {pointerLink(
              'source',
              bar.node,
              <rect
                x={bar.x}
                y={bar.y}
                width={bar.width}
                height={bar.height}
                data-testid="sankey-source"
                className={cn(!bar.node.color && 'fill-ink')}
                style={nodeFill(bar.node)}
              />,
            )}
          </g>
        ))}
        {pointerLink(
          'middle',
          null,
          <rect
            x={layout.middle.x}
            y={layout.middle.y}
            width={layout.middle.width}
            height={layout.middle.height}
            className="fill-ink"
          />,
        )}
        {layout.destinations.map((bar) => (
          <g key={bar.node.id}>
            {pointerLink(
              'destination',
              bar.node,
              <rect
                x={bar.x}
                y={bar.y}
                width={bar.width}
                height={bar.height}
                data-testid="sankey-destination"
                className={cn(bar.node.kind === 'leftover' && 'fill-positive')}
                style={nodeFill(bar.node)}
              />,
            )}
          </g>
        ))}
        {groupLabels(layout.labels).map(({ key, side, node, labels }) => (
          <Link
            key={key}
            href={hrefFor(node)}
            aria-label={flowTooltip(node, flow.total)}
            data-testid="sankey-link"
            className="focus-ring"
            {...hover(keyOf(side, node))}
          >
            {labels.map((label) => (
              <text
                key={`${label.text}-${label.y}`}
                x={label.x}
                y={label.y}
                textAnchor={label.anchor}
                fontSize={label.size}
                className={cn('svg-label-halo', label.tone === 'ink' ? 'fill-ink' : 'fill-muted')}
              >
                {label.text}
              </text>
            ))}
          </Link>
        ))}
      </svg>
      {tooltip && (
        <div
          aria-hidden
          data-testid="sankey-tooltip"
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full border border-line bg-paper px-2 py-1 text-xs whitespace-nowrap text-ink"
          style={{ left: tooltip.x, top: tooltip.y - TOOLTIP_OFFSET }}
        >
          {tooltip.text}
        </div>
      )}
      <FlowTable flow={flow} monthName={monthName} />
    </div>
  );
}

// Os rótulos de um mesmo nó (nome e valor da fonte) ficam num link só
function groupLabels(labels: SankeyLabel[]) {
  const groups = new Map<
    string,
    { key: string; side: SankeySide; node: FlowNode | null; labels: SankeyLabel[] }
  >();
  for (const label of labels) {
    const key = keyOf(label.side, label.node);
    const group = groups.get(key) ?? { key, side: label.side, node: label.node, labels: [] };
    group.labels.push(label);
    groups.set(key, group);
  }
  return [...groups.values()];
}

// Cor gravada (categoria, grupo, "Do saldo") vai em style; tinta e verde ficam nas classes
function nodeFill(node: FlowNode) {
  return node.color ? { fill: node.color } : undefined;
}

// Esquerda em tinta clara ("Do saldo" no cinza dele); direita na cor do destino, mais clara.
// Com outra faixa em destaque, a cor continua e só fica mais clara
function Band({ band, side, dimmed }: { band: SankeyBand; side: SankeySide; dimmed: boolean }) {
  const { kind } = band.node;
  const tokenClass =
    side === 'source'
      ? kind !== 'from-balance' && (dimmed ? 'fill-ink/5' : 'fill-ink/10')
      : kind === 'leftover' && (dimmed ? 'fill-positive/15' : 'fill-positive/30');
  return (
    <path
      d={band.path}
      data-testid="sankey-band"
      data-dimmed={dimmed || undefined}
      className={cn(tokenClass)}
      style={tokenClass ? undefined : nodeFill(band.node)}
      fillOpacity={tokenClass ? undefined : dimmed ? DIMMED_BAND_OPACITY : BAND_OPACITY}
    />
  );
}

// Os valores do desenho com centavos, para leitor de tela
function FlowTable({ flow, monthName }: { flow: MoneyFlow; monthName: string }) {
  const rows = [
    ...flow.sources.map((node) => ({ from: node.label, to: MIDDLE_LABEL, node })),
    ...flow.destinations.map((node) => ({ from: MIDDLE_LABEL, to: node.label, node })),
  ];
  return (
    <table className="sr-only">
      <caption>Para onde foi o dinheiro em {monthName}</caption>
      <thead>
        <tr>
          <th scope="col">De</th>
          <th scope="col">Para</th>
          <th scope="col">Valor</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ from, to, node }) => (
          <tr key={`${from}-${to}-${node.id}`}>
            <td>{from}</td>
            <td>{to}</td>
            <td>
              <Money cents={node.amount} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
