import type { Period } from '@repo/shared';
import type { ReactNode } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import type { Tag } from '@/domains/tags/services/tags';
import { AddFilterChip, AppliedFilterChip } from '@/domains/transactions/components/FilterChip';
import type { FilterSection } from '@/domains/transactions/components/filters/sections';
import { PeriodChip } from '@/domains/transactions/components/PeriodChip';
import { SearchField } from '@/domains/transactions/components/SearchField';
import {
  accountsChipLabel,
  amountChipLabel,
  categoriesChipLabel,
  tagsChipLabel,
  typesChipLabel,
} from '@/domains/transactions/utils/filter-labels';
import {
  hasActiveFilters,
  type StatementFilters,
} from '@/domains/transactions/utils/statement-filters';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';

type StatementToolbarProps = {
  filters: StatementFilters;
  currentMonth: Period;
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
  isDesktop: boolean;
  onOpen: (section: FilterSection) => void;
  onApply: (filters: StatementFilters) => void;
  onClear: () => void;
  onSearch: (search: string) => void;
  // O chip do lote de importação (?importacao=), montado pela tela
  importChip?: ReactNode;
};

type ChipSpec = {
  section: Exclude<FilterSection, 'period'>;
  addLabel: string;
  removeLabel: string;
  label: string | null;
  cleared: Partial<StatementFilters>;
};

// Busca e chips do artboard; o chip abre o modal na seção dele
export function StatementToolbar({
  filters,
  currentMonth,
  accounts,
  categories,
  tags,
  isDesktop,
  onOpen,
  onApply,
  onClear,
  onSearch,
  importChip,
}: StatementToolbarProps) {
  const chips: ChipSpec[] = [
    {
      section: 'account',
      addLabel: '+ Conta',
      removeLabel: 'Remover filtro de conta',
      label: accountsChipLabel(filters.accountIds, accounts),
      cleared: { accountIds: [] },
    },
    {
      section: 'category',
      addLabel: '+ Categoria',
      removeLabel: 'Remover filtro de categoria',
      label: categoriesChipLabel(filters.categoryIds, categories),
      cleared: { categoryIds: [] },
    },
    {
      section: 'type',
      addLabel: '+ Tipo',
      removeLabel: 'Remover filtro de tipo',
      label: typesChipLabel(filters.types),
      cleared: { types: [] },
    },
    {
      section: 'amount',
      addLabel: '+ Valor',
      removeLabel: 'Remover filtro de valor',
      label: amountChipLabel(filters.minAmount, filters.maxAmount),
      cleared: { minAmount: null, maxAmount: null },
    },
    {
      section: 'tag',
      addLabel: '+ Tag',
      removeLabel: 'Remover filtro de tag',
      label: tagsChipLabel(filters.tagIds, tags),
      cleared: { tagIds: [] },
    },
  ];

  return (
    <div
      className={cn(
        isDesktop
          ? 'flex flex-wrap items-center gap-2 border-b border-line px-8 py-3.5'
          : 'flex flex-col gap-2.5 px-5 pt-3.5',
      )}
    >
      <SearchField search={filters.search} isDesktop={isDesktop} onSearch={onSearch} />

      <div
        className={cn(
          'flex gap-1.5 md:gap-2',
          isDesktop ? 'contents' : '-mx-5 overflow-x-auto px-5 pb-0.5',
        )}
      >
        <PeriodChip
          period={filters.period}
          currentMonth={currentMonth}
          isDesktop={isDesktop}
          onOpen={() => onOpen('period')}
          onReset={() => onApply({ ...filters, period: currentMonth })}
        />
        {importChip}
        {chips.map((chip) =>
          chip.label ? (
            <AppliedFilterChip
              key={chip.section}
              label={chip.label}
              isDesktop={isDesktop}
              onOpen={() => onOpen(chip.section)}
              onRemove={() => onApply({ ...filters, ...chip.cleared })}
              removeLabel={chip.removeLabel}
            />
          ) : (
            // No celular, valor e tag ficam só no modal, como o valor no artboard
            (isDesktop || (chip.section !== 'amount' && chip.section !== 'tag')) && (
              <AddFilterChip
                key={chip.section}
                label={chip.addLabel}
                isDesktop={isDesktop}
                onClick={() => onOpen(chip.section)}
              />
            )
          ),
        )}
        {hasActiveFilters(filters, currentMonth) && (
          <Button onClick={onClear} className={cn('flex-none', !isDesktop && 'text-[13px]')}>
            Limpar filtros
          </Button>
        )}
      </div>
    </div>
  );
}
