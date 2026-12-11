import { useState, type PointerEvent } from 'react';

import { NetWorthTooltip } from '@/domains/accounts/components/NetWorthTooltip';
import type { NetWorthPoint } from '@/domains/accounts/services/accounts';
import {
  nearestPointIndex,
  netWorthChartCoordinates,
  netWorthChartPaths,
  netWorthMonthLabels,
} from '@/domains/accounts/utils/net-worth-chart';
import { cn } from '@/shared/utils/cn';

const GRID_LINES = ['top-1/4', 'top-1/2', 'top-3/4'];

// Decorativo: a variação em texto, ao lado do número, é a informação
export function NetWorthChart({ points }: { points: NetWorthPoint[] }) {
  const { line, area } = netWorthChartPaths(points);
  const labels = netWorthMonthLabels(points);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  function showNearest(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setActiveIndex(nearestPointIndex(event.clientX - rect.left, rect.width, points.length));
  }

  const activePoint = activeIndex === null ? undefined : points[activeIndex];
  const activeCoordinate =
    activeIndex === null ? undefined : netWorthChartCoordinates(points)[activeIndex];

  return (
    <div aria-hidden="true" data-testid="net-worth-chart" className="flex flex-col gap-2">
      <div
        data-testid="net-worth-chart-area"
        className="relative h-35 touch-pan-y md:h-50"
        onPointerDown={showNearest}
        onPointerMove={showNearest}
        onPointerLeave={() => setActiveIndex(null)}
        onPointerCancel={() => setActiveIndex(null)}
      >
        {GRID_LINES.map((position) => (
          <div
            key={position}
            className={cn('absolute right-0 left-0 border-t border-dashed border-line', position)}
          />
        ))}
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          className="absolute inset-0 block animate-chart-reveal motion-reduce:animate-none"
        >
          <path d={area} className="fill-ink/5" />
          <path
            d={line}
            fill="none"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-ink"
          />
        </svg>
        {activePoint && activeCoordinate && (
          <NetWorthTooltip
            point={activePoint}
            coordinate={activeCoordinate}
            isLast={activeIndex === points.length - 1}
          />
        )}
      </div>

      <div className="flex justify-between">
        {labels.map((label, index) => (
          <span
            key={points[index]?.date}
            // No celular, um rótulo sim e um não, sempre com o último
            className={cn(
              'font-mono text-xs text-muted',
              (labels.length - 1 - index) % 2 === 1 && 'max-md:invisible',
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
