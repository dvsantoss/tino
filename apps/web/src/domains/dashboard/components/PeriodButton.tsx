import type { MonthKey } from '@repo/shared';

import { periodButtonLabel, periodMonthLabel } from '@/domains/dashboard/utils/overview-labels';
import { CalendarIcon, ChevronDownIcon } from '@/shared/components/icons';

type PeriodButtonProps = {
  month: MonthKey;
  isDesktop: boolean;
  onOpen: () => void;
};

// Desktop: "1 – 30 nov 2026" com o calendário; celular: "Novembro 2026" com a seta
export function PeriodButton({ month, isDesktop, onOpen }: PeriodButtonProps) {
  const label = isDesktop ? periodButtonLabel(month) : periodMonthLabel(month);

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`Período: ${periodMonthLabel(month)}`}
      onClick={onOpen}
      className={
        isDesktop
          ? 'focus-ring flex h-9 items-center gap-2 border border-line bg-paper px-3 hover:bg-surface'
          : 'focus-ring flex h-11 items-center gap-1.5 border border-line bg-paper px-3'
      }
    >
      {isDesktop && <CalendarIcon size={15} strokeWidth={1.8} />}
      {label}
      {!isDesktop && <ChevronDownIcon size={14} strokeWidth={1.8} />}
    </button>
  );
}
