import { ENTRY_TYPES, type EntryType } from '@repo/shared';

import { cn } from '@/shared/utils/cn';

export const ENTRY_TYPE_LABELS: Record<EntryType, string> = {
  EXPENSE: 'Despesa',
  INCOME: 'Receita',
};

type TypeToggleProps = {
  value: EntryType;
  onChange: (type: EntryType) => void;
  className?: string;
};

// Seletor segmentado do artboard; a Transferência entra na T18
export function TypeToggle({ value, onChange, className }: TypeToggleProps) {
  return (
    <div role="group" aria-label="Tipo" className="grid grid-cols-2 border border-line">
      {ENTRY_TYPES.map((type, index) => {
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
            {ENTRY_TYPE_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}
