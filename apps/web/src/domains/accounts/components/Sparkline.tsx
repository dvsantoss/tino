import type { IsoDate } from '@repo/shared';
import { useState, type PointerEvent } from 'react';

import { nearestPointIndex } from '@/domains/accounts/utils/net-worth-chart';
import { sparklineLabel, sparklinePath, sparklinePoints } from '@/domains/accounts/utils/sparkline';
import { Money } from '@/shared/components/Money';

type SparklineProps = {
  values: number[];
  negative: boolean;
  day: IsoDate;
};

// Decorativo: o número ao lado é a informação; o hover detalha cada mês
export function Sparkline({ values, negative, day }: SparklineProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? undefined : sparklinePoints(values)[activeIndex];

  function showNearest(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setActiveIndex(nearestPointIndex(event.clientX - rect.left, rect.width, values.length));
  }

  return (
    <div
      aria-hidden="true"
      data-testid="sparkline"
      className="relative h-8 w-32.5"
      onPointerMove={showNearest}
      onPointerLeave={() => setActiveIndex(null)}
    >
      <svg
        width="130"
        height="32"
        viewBox="0 0 120 40"
        preserveAspectRatio="none"
        className="block animate-chart-reveal overflow-visible motion-reduce:animate-none"
      >
        <path
          d={sparklinePath(values)}
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className={negative ? 'stroke-alert' : 'stroke-ink'}
        />
      </svg>
      {active && activeIndex !== null && (
        <div
          data-testid="sparkline-tooltip"
          className="pointer-events-none animate-fade-in motion-reduce:animate-none"
        >
          <div
            className={`absolute size-1.5 -translate-x-1/2 -translate-y-1/2 ${negative ? 'bg-alert' : 'bg-ink'}`}
            style={{ left: `${(active.x / 120) * 100}%`, top: `${(active.y / 40) * 100}%` }}
          />
          <div className="absolute top-1/2 right-full z-10 mr-3 flex -translate-y-1/2 flex-col gap-0.5 border border-line bg-paper px-3 py-2 whitespace-nowrap">
            <span className="font-mono text-xs text-muted">
              {sparklineLabel(activeIndex, values.length, day)}
            </span>
            <Money
              cents={values[activeIndex]!}
              tone={values[activeIndex]! < 0 ? 'alert' : 'neutral'}
              className="type-data font-medium"
            />
          </div>
        </div>
      )}
    </div>
  );
}
