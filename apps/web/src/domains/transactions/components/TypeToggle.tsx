import { ENTRY_TYPES, type TransactionType } from '@repo/shared';

import { cn } from '@/shared/utils/cn';

export const TYPE_LABELS: Record<TransactionType, string> = {
  EXPENSE: 'Despesa',
  INCOME: 'Receita',
  TRANSFER: 'Transferência',
};

type TypeToggleProps = {
  value: TransactionType;
  onChange: (type: TransactionType) => void;
  // O modal oferece os três; o detalhe de receita ou despesa, só os dois
  types?: readonly TransactionType[];
  className?: string;
};

// Seletor segmentado do artboard
export function TypeToggle({ value, onChange, types = ENTRY_TYPES, className }: TypeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Tipo"
      className={cn('grid border border-line', types.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}
    >
      {types.map((type, index) => {
        const selected = type === value;
        return (
          <button
            key={type}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(type)}
            className={cn(
              'focus-ring h-10',
              index > 0 && 'border-l border-line',
              selected ? 'bg-ink text-paper' : 'bg-paper text-muted',
              className,
            )}
          >
            {TYPE_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}
