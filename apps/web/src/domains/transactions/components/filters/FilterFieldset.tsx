import type { ReactNode } from 'react';

import type { FilterSection } from '@/domains/transactions/components/filters/sections';
import { cn } from '@/shared/utils/cn';

type FilterFieldsetProps = {
  section: FilterSection;
  legend: string;
  children: ReactNode;
};

// data-section: o modal abre e põe o foco na seção do chip clicado
export function FilterFieldset({ section, legend, children }: FilterFieldsetProps) {
  return (
    <fieldset data-section={section} className="flex min-w-0 flex-col gap-2.5">
      <legend className="type-label mb-2.5">{legend}</legend>
      {children}
    </fieldset>
  );
}

type CheckboxRowProps = {
  label: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
};

export function CheckboxRow({ label, checked, disabled, onChange, className }: CheckboxRowProps) {
  return (
    <label
      className={cn(
        'flex items-center gap-2',
        disabled ? 'cursor-not-allowed text-muted' : 'cursor-pointer',
        className,
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="focus-ring size-4 shrink-0 accent-ink"
      />
      {label}
    </label>
  );
}

export function toggle<T>(list: T[], value: T, checked: boolean): T[] {
  return checked ? [...list, value] : list.filter((item) => item !== value);
}
