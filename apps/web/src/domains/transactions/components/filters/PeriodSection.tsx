import { addMonths, monthPeriod } from '@repo/shared';

import { FilterFieldset } from '@/domains/transactions/components/filters/FilterFieldset';
import type { FiltersDraft } from '@/domains/transactions/schemas/statement-filters.schema';
import { periodLabel } from '@/domains/transactions/utils/period-label';
import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/components/icons';
import { Input } from '@/shared/components/Input';
import { cn } from '@/shared/utils/cn';

type PeriodSectionProps = {
  draft: FiltersDraft;
  errors: Partial<Record<'from' | 'to', string>>;
  onChange: (patch: Partial<FiltersDraft>) => void;
};

const MODES = [
  { value: 'month', label: 'Mês' },
  { value: 'custom', label: 'Personalizado' },
] as const;

export function PeriodSection({ draft, errors, onChange }: PeriodSectionProps) {
  return (
    <FilterFieldset section="period" legend="Período">
      <div
        role="group"
        aria-label="Tipo de período"
        className="grid grid-cols-2 border border-line"
      >
        {MODES.map((mode, index) => {
          const selected = draft.periodMode === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange({ periodMode: mode.value })}
              className={cn(
                'focus-ring h-10',
                index > 0 && 'border-l border-line',
                selected ? 'bg-ink text-paper' : 'bg-paper text-muted',
              )}
            >
              {mode.label}
            </button>
          );
        })}
      </div>

      {draft.periodMode === 'month' ? (
        <div className="flex h-10.5 items-center justify-between border border-line">
          <button
            type="button"
            aria-label="Mês anterior"
            onClick={() => onChange({ month: addMonths(draft.month, -1) })}
            className="focus-ring flex size-10.5 items-center justify-center"
          >
            <ChevronLeftIcon size={16} strokeWidth={1.8} />
          </button>
          <span aria-live="polite">{periodLabel(monthPeriod(draft.month))}</span>
          <button
            type="button"
            aria-label="Próximo mês"
            onClick={() => onChange({ month: addMonths(draft.month, 1) })}
            className="focus-ring flex size-10.5 items-center justify-center"
          >
            <ChevronRightIcon size={16} strokeWidth={1.8} />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5">
          <Input
            label="De"
            type="date"
            value={draft.from}
            error={errors.from}
            onChange={(event) => onChange({ from: event.target.value })}
          />
          <Input
            label="Até"
            type="date"
            value={draft.to}
            error={errors.to}
            onChange={(event) => onChange({ to: event.target.value })}
          />
        </div>
      )}
    </FilterFieldset>
  );
}
