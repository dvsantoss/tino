'use client';

import { formatBRL, monthStart, type Period } from '@repo/shared';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import type { Tag } from '@/domains/tags/services/tags';
import { AccountSection } from '@/domains/transactions/components/filters/AccountSection';
import { AmountSection } from '@/domains/transactions/components/filters/AmountSection';
import { CategorySection } from '@/domains/transactions/components/filters/CategorySection';
import { PeriodSection } from '@/domains/transactions/components/filters/PeriodSection';
import type { FilterSection } from '@/domains/transactions/components/filters/sections';
import { TagSection } from '@/domains/transactions/components/filters/TagSection';
import { TypeSection } from '@/domains/transactions/components/filters/TypeSection';
import {
  filtersDraftSchema,
  type FiltersDraft,
} from '@/domains/transactions/schemas/statement-filters.schema';
import {
  defaultFilters,
  isFullMonth,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';

type FiltersDialogProps = {
  // null: fechado; a seção é onde o modal abre e põe o foco
  section: FilterSection | null;
  filters: StatementFilters;
  currentMonth: Period;
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
  onApply: (filters: StatementFilters) => void;
  onClose: () => void;
};

type DraftErrors = Partial<Record<'from' | 'to' | 'minAmount' | 'maxAmount', string>>;

export function FiltersDialog({ section, onClose, ...props }: FiltersDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={section !== null} onClose={onClose} labelledBy={titleId}>
      {/* Desmonta ao fechar: cada abertura parte dos filtros aplicados */}
      {section !== null && (
        <FiltersForm {...props} section={section} titleId={titleId} onClose={onClose} />
      )}
    </Dialog>
  );
}

type FiltersFormProps = Omit<FiltersDialogProps, 'section'> & {
  section: FilterSection;
  titleId: string;
};

function FiltersForm({
  section,
  titleId,
  filters,
  currentMonth,
  accounts,
  categories,
  tags,
  onApply,
  onClose,
}: FiltersFormProps) {
  const [draft, setDraft] = useState<FiltersDraft>(() => toDraft(filters, currentMonth));
  const [errors, setErrors] = useState<DraftErrors>({});
  const bodyRef = useRef<HTMLDivElement>(null);

  // Depois do showModal, que põe o foco no primeiro controle do modal
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      bodyRef.current
        ?.querySelector<HTMLElement>(
          `[data-section="${section}"] :is(input, button):not(:disabled)`,
        )
        ?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [section]);

  function change(patch: Partial<FiltersDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = filtersDraftSchema.safeParse(draft);
    if (!result.success) {
      const next: DraftErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof DraftErrors;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    // A busca não está no modal: continua a que estava
    // A busca e o lote de importação não têm seção no modal: seguem como estão
    onApply({ ...result.data, search: filters.search, importBatchId: filters.importBatchId });
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex h-full flex-col">
      <DialogHeader
        title="Filtros"
        titleId={titleId}
        onCancel={onClose}
        mobileAction={
          <button type="submit" className="focus-ring flex h-11 items-center px-3 font-medium">
            Aplicar
          </button>
        }
      />

      <div
        ref={bodyRef}
        className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5 md:max-h-[60vh] md:px-6"
      >
        <PeriodSection draft={draft} errors={errors} onChange={change} />
        <AccountSection
          accounts={accounts}
          selected={draft.accountIds}
          onChange={(accountIds) => change({ accountIds })}
        />
        <CategorySection
          categories={categories}
          selected={draft.categoryIds}
          onChange={(categoryIds) => change({ categoryIds })}
        />
        <TypeSection selected={draft.types} onChange={(types) => change({ types })} />
        <AmountSection
          minAmount={draft.minAmount}
          maxAmount={draft.maxAmount}
          errors={errors}
          onChange={change}
        />
        <TagSection tags={tags} selected={draft.tagIds} onChange={(tagIds) => change({ tagIds })} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-5 py-4 md:px-6">
        <Button
          size="lg"
          onClick={() => {
            setDraft(toDraft(defaultFilters(currentMonth), currentMonth));
            setErrors({});
          }}
        >
          Limpar
        </Button>
        <div className="flex gap-2 max-md:hidden">
          <Button size="lg" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="lg">
            Aplicar
          </Button>
        </div>
      </div>
    </form>
  );
}

// Os valores voltam ao texto que o campo mostra: 5050 → "50,50"
function amountText(cents: number | null): string {
  return cents === null ? '' : formatBRL(cents, { withSymbol: false });
}

function toDraft(filters: StatementFilters, currentMonth: Period): FiltersDraft {
  const fullMonth = isFullMonth(filters.period);
  return {
    periodMode: fullMonth ? 'month' : 'custom',
    month: fullMonth ? filters.period.start : monthStart(currentMonth.start),
    from: fullMonth ? '' : filters.period.start,
    to: fullMonth ? '' : filters.period.end,
    accountIds: filters.accountIds,
    categoryIds: filters.categoryIds,
    tagIds: filters.tagIds,
    types: filters.types,
    minAmount: amountText(filters.minAmount),
    maxAmount: amountText(filters.maxAmount),
  };
}
