import type { Period } from '@repo/shared';

import { periodLabel } from '@/domains/transactions/utils/period-label';
import { cn } from '@/shared/utils/cn';

type PeriodChipProps = {
  period: Period;
  isDesktop: boolean;
};

// Só a etiqueta: trocar de período e o "×" chegam com os filtros
export function PeriodChip({ period, isDesktop }: PeriodChipProps) {
  return (
    <span
      className={cn(
        'inline-flex h-9 items-center border px-3',
        isDesktop ? 'border-line bg-surface-active' : 'border-ink bg-ink text-[13px] text-paper',
      )}
    >
      {periodLabel(period, !isDesktop)}
    </span>
  );
}
