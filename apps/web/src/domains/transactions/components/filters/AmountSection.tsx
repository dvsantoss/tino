import { FilterFieldset } from '@/domains/transactions/components/filters/FilterFieldset';
import type { FiltersDraft } from '@/domains/transactions/schemas/statement-filters.schema';
import { Input } from '@/shared/components/Input';

type AmountSectionProps = {
  minAmount: string;
  maxAmount: string;
  errors: Partial<Record<'minAmount' | 'maxAmount', string>>;
  onChange: (patch: Partial<FiltersDraft>) => void;
};

// Valor sem sinal: "De 50" pega a despesa de −R$ 60 e a receita de +R$ 60
export function AmountSection({ minAmount, maxAmount, errors, onChange }: AmountSectionProps) {
  return (
    <FilterFieldset section="amount" legend="Valor">
      <div className="grid grid-cols-2 gap-3.5">
        <Input
          label="De (R$)"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={minAmount}
          error={errors.minAmount}
          onChange={(event) => onChange({ minAmount: event.target.value })}
        />
        <Input
          label="Até (R$)"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={maxAmount}
          error={errors.maxAmount}
          onChange={(event) => onChange({ maxAmount: event.target.value })}
        />
      </div>
    </FilterFieldset>
  );
}
