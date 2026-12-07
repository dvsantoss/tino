import type { TransactionType } from '@repo/shared';

import {
  CheckboxRow,
  FilterFieldset,
  toggle,
} from '@/domains/transactions/components/filters/FilterFieldset';
import { TYPE_LABELS, TYPE_ORDER } from '@/domains/transactions/utils/filter-labels';

type TypeSectionProps = {
  selected: TransactionType[];
  onChange: (types: TransactionType[]) => void;
};

export function TypeSection({ selected, onChange }: TypeSectionProps) {
  return (
    <FilterFieldset section="type" legend="Tipo">
      {TYPE_ORDER.map((type) => (
        <CheckboxRow
          key={type}
          label={TYPE_LABELS[type]}
          checked={selected.includes(type)}
          onChange={(checked) => onChange(toggle(selected, type, checked))}
        />
      ))}
    </FilterFieldset>
  );
}
