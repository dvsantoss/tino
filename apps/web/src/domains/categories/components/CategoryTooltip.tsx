import type { CSSProperties } from 'react';

import { cn } from '@/shared/utils/cn';

type CategoryTooltipProps = {
  title: string;
  lines: string[];
  // Só a posição: quem usa decide onde o cartão fica
  className?: string;
  style?: CSSProperties;
};

// Decorativo e sem foco: o mesmo texto vai em sr-only ao lado do item
export function CategoryTooltip({ title, lines, className, style }: CategoryTooltipProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="category-tooltip"
      className={cn(
        'pointer-events-none absolute z-10 flex animate-fade-in flex-col gap-0.5 border border-line bg-paper px-3 py-2 whitespace-nowrap motion-reduce:animate-none',
        className,
      )}
      style={style}
    >
      <span className="font-mono text-xs text-muted">{title}</span>
      {lines.map((line) => (
        <span key={line} className="type-data">
          {line}
        </span>
      ))}
    </div>
  );
}
