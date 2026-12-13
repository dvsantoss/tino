'use client';

import { formatDate, monthKeyToDate, parseIsoDate, type MonthKey } from '@repo/shared';
import { useId, useState } from 'react';

import { DialogHeader } from '@/shared/components/DialogHeader';
import { Dialog } from '@/shared/components/Dialog';
import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

type PeriodDialogProps = {
  open: boolean;
  month: MonthKey;
  onSelect: (month: MonthKey) => void;
  onClose: () => void;
};

export function PeriodDialog({ open, month, onSelect, onClose }: PeriodDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <DialogHeader title="Período" titleId={titleId} onCancel={onClose} />
      {/* Desmonta ao fechar: cada abertura parte do ano do mês escolhido */}
      {open && <MonthGrid month={month} onSelect={onSelect} />}
    </Dialog>
  );
}

const MONTH_NUMBERS = Array.from({ length: 12 }, (_, index) => index + 1);
const STEP_BUTTON = 'focus-ring flex size-10.5 items-center justify-center';

function MonthGrid({ month, onSelect }: Pick<PeriodDialogProps, 'month' | 'onSelect'>) {
  const [year, setYear] = useState(() => parseIsoDate(monthKeyToDate(month)).year);

  return (
    <div className="flex flex-col gap-4 px-5 py-5 md:px-6">
      <div className="flex h-10.5 items-center justify-between border border-line">
        <button
          type="button"
          aria-label="Ano anterior"
          onClick={() => setYear(year - 1)}
          className={STEP_BUTTON}
        >
          <ChevronLeftIcon size={16} strokeWidth={1.8} />
        </button>
        <span aria-live="polite" className="type-data">
          {year}
        </span>
        <button
          type="button"
          aria-label="Próximo ano"
          onClick={() => setYear(year + 1)}
          className={STEP_BUTTON}
        >
          <ChevronRightIcon size={16} strokeWidth={1.8} />
        </button>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {MONTH_NUMBERS.map((number) => {
          const key = `${year}-${String(number).padStart(2, '0')}`;
          const date = monthKeyToDate(key);
          const selected = key === month;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={selected}
              aria-label={formatDate(date, 'monthYear')}
              onClick={() => onSelect(key)}
              className={cn(
                'focus-ring type-data h-10.5 border',
                selected ? 'border-ink bg-ink text-paper' : 'border-line bg-paper hover:bg-surface',
              )}
            >
              {formatDate(date, 'shortMonth')}
            </button>
          );
        })}
      </div>
    </div>
  );
}
