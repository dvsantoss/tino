import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

export type TrendTooltipRow = {
  key: string;
  label: string;
  cents: number;
  // Amostra da série: classe do token ou cor da categoria
  swatchClassName?: string;
  swatchColor?: string;
  strong?: boolean;
};

type TrendTooltipProps = {
  title: string;
  note?: string;
  rows: TrendTooltipRow[];
  // Centro da coluna, de 0 a 100
  left: number;
};

// Decorativo e sem foco: a tabela para leitor de tela tem os mesmos valores
export function TrendTooltip({ title, note, rows, left }: TrendTooltipProps) {
  // O cartão fica do lado da coluna com mais espaço
  const onRight = left < 50;

  return (
    <div
      data-testid="trend-tooltip"
      className="pointer-events-none absolute top-2 z-10 flex animate-fade-in flex-col gap-1 border border-line bg-paper px-3 py-2 whitespace-nowrap motion-reduce:animate-none"
      style={
        onRight
          ? { left: `${left}%`, marginLeft: 16 }
          : { right: `${100 - left}%`, marginRight: 16 }
      }
    >
      <span className="font-mono text-xs text-muted">
        {title}
        {note && ` · ${note}`}
      </span>
      {rows.map(({ key, label, cents, swatchClassName, swatchColor, strong }) => (
        <span key={key} className="type-data flex items-center gap-2">
          {(swatchClassName ?? swatchColor) && (
            <span
              className={cn('size-2 flex-none', swatchClassName)}
              style={swatchColor ? { backgroundColor: swatchColor } : undefined}
            />
          )}
          <span className={cn('flex-1', !strong && 'text-muted')}>{label}</span>
          <Money cents={cents} className={cn('ml-4', strong && 'font-medium')} />
        </span>
      ))}
    </div>
  );
}
