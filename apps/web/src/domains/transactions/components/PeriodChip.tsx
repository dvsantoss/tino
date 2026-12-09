import type { Period } from '@repo/shared';

import { AppliedFilterChip } from '@/domains/transactions/components/FilterChip';
import { periodChipLabel } from '@/domains/transactions/utils/filter-labels';
import { isSamePeriod } from '@/domains/transactions/utils/statement-filters';

type PeriodChipProps = {
  period: Period;
  currentMonth: Period;
  isDesktop: boolean;
  onOpen: () => void;
  onReset: () => void;
};

// O "×" volta ao mês atual; no próprio mês atual não teria o que fazer
export function PeriodChip({ period, currentMonth, isDesktop, onOpen, onReset }: PeriodChipProps) {
  const isCurrent = isSamePeriod(period, currentMonth);

  return (
    <AppliedFilterChip
      label={periodChipLabel(period, !isDesktop)}
      isDesktop={isDesktop}
      onOpen={onOpen}
      onRemove={isCurrent ? undefined : onReset}
      removeLabel="Voltar ao mês atual"
    />
  );
}
