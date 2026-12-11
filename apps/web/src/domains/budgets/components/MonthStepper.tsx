import { formatDate, monthKeyToDate, shiftMonthKey, type MonthKey } from '@repo/shared';

import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/components/icons';

type MonthStepperProps = {
  month: MonthKey;
  onChange: (month: MonthKey) => void;
};

const STEP_BUTTON = 'focus-ring flex h-8.5 w-9 items-center justify-center bg-paper text-ink';

// "NOV 2026" entre as setas, como na topbar do artboard
export function MonthStepper({ month, onChange }: MonthStepperProps) {
  return (
    <div className="flex items-center border border-line">
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => onChange(shiftMonthKey(month, -1))}
        className={STEP_BUTTON}
      >
        <ChevronLeftIcon size={14} strokeWidth={1.8} />
      </button>
      <span aria-live="polite" className="type-data px-2.5 uppercase">
        {formatDate(monthKeyToDate(month), 'shortMonthYear')}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => onChange(shiftMonthKey(month, 1))}
        className={STEP_BUTTON}
      >
        <ChevronRightIcon size={14} strokeWidth={1.8} />
      </button>
    </div>
  );
}
