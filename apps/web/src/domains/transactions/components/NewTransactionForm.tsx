'use client';

import Link from 'next/link';
import { useId, useRef, type KeyboardEvent, type RefObject } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import { CategoryChips } from '@/domains/transactions/components/CategoryChips';
import { TypeToggle } from '@/domains/transactions/components/TypeToggle';
import type { NewTransactionFormState } from '@/domains/transactions/hooks/useNewTransactionForm';
import {
  categoryOptions,
  subcategoriesOf,
  topLevelIdOf,
} from '@/domains/transactions/utils/category-options';
import {
  formatDateRow,
  QUICK_DATE_LABELS,
  quickDateOf,
  quickDates,
  type QuickDate,
} from '@/domains/transactions/utils/quick-dates';
import { formatTypedAmount } from '@/domains/transactions/utils/keypad';
import { isSaveShortcut, saveShortcutLabel } from '@/domains/transactions/utils/shortcut-label';
import { Button } from '@/shared/components/Button';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { CalendarIcon } from '@/shared/components/icons';
import { Input } from '@/shared/components/Input';
import { Select } from '@/shared/components/Select';
import { cn } from '@/shared/utils/cn';

export const SAVED_MESSAGE = 'Transação salva. Pode lançar a próxima.';

const QUICK_DATES: QuickDate[] = ['today', 'yesterday'];

export const NO_CATEGORY_MESSAGES = {
  EXPENSE: 'Você ainda não tem categorias de despesa.',
  INCOME: 'Você ainda não tem categorias de receita.',
} as const;

type NewTransactionFormProps = {
  form: NewTransactionFormState;
  accounts: Account[];
  categories: Category[];
  titleId: string;
  amountRef: RefObject<HTMLInputElement | null>;
  createAnother: boolean;
  onCreateAnotherChange: (value: boolean) => void;
  onCancel: () => void;
};

// Modal do NovaTransacao.dc.html, sem Transferência, parcelamento, Repetir, Tags e regras
export function NewTransactionForm({
  form,
  accounts,
  categories,
  titleId,
  amountRef,
  createAnother,
  onCreateAnotherChange,
  onCancel,
}: NewTransactionFormProps) {
  const { values, errors } = form;
  const formRef = useRef<HTMLFormElement>(null);

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (!isSaveShortcut(event)) return;
    event.preventDefault();
    formRef.current?.requestSubmit();
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      onKeyDown={handleKeyDown}
      className="flex h-full flex-col"
    >
      <DialogHeader title="Nova transação" titleId={titleId} onCancel={onCancel} />

      <div className="flex flex-1 flex-col gap-4.5 overflow-y-auto px-6 py-5">
        <TypeToggle value={values.type} onChange={form.changeType} />

        <AmountField form={form} amountRef={amountRef} />

        <Input
          label="Descrição"
          name="description"
          autoComplete="off"
          value={values.description}
          error={errors.description}
          onChange={(event) => form.change('description', event.target.value)}
        />

        <div className="grid grid-cols-2 gap-3.5">
          <DateField form={form} />
          <Select
            label="Conta"
            name="accountId"
            value={values.accountId}
            error={errors.accountId}
            onChange={(event) => form.change('accountId', event.target.value)}
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </div>

        <CategoryField form={form} categories={categories} />

        {form.submitError && (
          <p role="alert" className="type-note text-alert">
            {form.submitError}
          </p>
        )}
        <p role="status" className="type-note text-positive empty:hidden">
          {form.saved ? SAVED_MESSAGE : ''}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-6 py-4">
        <label className="flex cursor-pointer items-center gap-2 text-prose">
          <input
            type="checkbox"
            checked={createAnother}
            onChange={(event) => onCreateAnotherChange(event.target.checked)}
            className="focus-ring size-4 accent-ink"
          />
          Criar outra depois de salvar
        </label>
        <div className="flex gap-2">
          <Button size="lg" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={form.pending}
            aria-keyshortcuts="Meta+Enter Control+Enter"
          >
            Salvar
            <span aria-hidden="true" className="font-mono text-[11px] opacity-70">
              {saveShortcutLabel()}
            </span>
          </Button>
        </div>
      </div>
    </form>
  );
}

function AmountField({
  form,
  amountRef,
}: {
  form: NewTransactionFormState;
  amountRef: RefObject<HTMLInputElement | null>;
}) {
  const { values, errors } = form;
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const isIncome = values.type === 'INCOME';

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="type-label">
        Valor
      </label>
      <span
        className={cn(
          'flex items-baseline gap-2 border-b pb-1.5',
          errors.amount ? 'border-alert' : 'border-ink',
        )}
      >
        <span aria-hidden="true" className="type-figure text-[26px] text-muted">
          {isIncome ? '+R$' : '−R$'}
        </span>
        <input
          ref={amountRef}
          id={inputId}
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={values.amount}
          onChange={(event) => form.change('amount', formatTypedAmount(event.target.value))}
          aria-invalid={errors.amount ? true : undefined}
          aria-describedby={errors.amount ? errorId : undefined}
          className={cn(
            // Sem contorno de foco: a linha de baixo e o cursor já marcam o campo, como no artboard
            'type-figure min-w-0 flex-1 bg-transparent p-0 text-[52px] outline-none placeholder:text-mist',
            isIncome ? 'text-positive' : 'text-ink',
          )}
        />
      </span>
      {errors.amount && (
        <span id={errorId} className="type-note text-alert">
          {errors.amount}
        </span>
      )}
    </div>
  );
}

function DateField({ form }: { form: NewTransactionFormState }) {
  const { values, errors } = form;
  const labelId = useId();
  const pickerRef = useRef<HTMLInputElement>(null);
  const dates = quickDates();
  const quick = quickDateOf(values.date);

  function openPicker() {
    const picker = pickerRef.current;
    if (!picker) return;
    // Sem showPicker (navegadores antigos, jsdom), o foco no campo já deixa digitar a data
    if (typeof picker.showPicker === 'function') picker.showPicker();
    else picker.focus();
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="type-label">
        Data
      </span>
      <div role="group" aria-labelledby={labelId} className="relative flex gap-1.5">
        {QUICK_DATES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={quick === option}
            onClick={() => form.change('date', dates[option])}
            className={cn(
              'focus-ring h-10.5 flex-1 border',
              quick === option ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-muted',
            )}
          >
            {QUICK_DATE_LABELS[option]}
          </button>
        ))}
        <button
          type="button"
          aria-label="Escolher outra data"
          aria-pressed={quick === null}
          onClick={openPicker}
          className={cn(
            'focus-ring flex size-10.5 shrink-0 items-center justify-center border',
            quick === null ? 'border-ink bg-ink text-paper' : 'border-line bg-paper text-ink',
          )}
        >
          <CalendarIcon size={15} strokeWidth={1.8} />
        </button>
        <input
          ref={pickerRef}
          type="date"
          aria-label="Outra data"
          tabIndex={-1}
          value={values.date}
          onChange={(event) => {
            if (event.target.value) form.change('date', event.target.value);
          }}
          className="pointer-events-none absolute right-0 bottom-0 size-px opacity-0"
        />
      </div>
      {quick === null && values.date && (
        <span className="type-note text-muted">{formatDateRow(values.date)}</span>
      )}
      {errors.date && <span className="type-note text-alert">{errors.date}</span>}
    </div>
  );
}

function CategoryField({
  form,
  categories,
}: {
  form: NewTransactionFormState;
  categories: Category[];
}) {
  const { values, errors } = form;
  const options = categoryOptions(categories, values.type);
  const topLevelId = topLevelIdOf(categories, values.categoryId);
  const topLevel = options.find(({ category }) => category.id === topLevelId)?.category;
  const subcategories = subcategoriesOf(categories, topLevelId);

  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="type-label">Categoria</span>
        {options.length === 0 ? (
          <p className="type-body text-prose">
            {NO_CATEGORY_MESSAGES[values.type]}{' '}
            <Link href="/categorias" className="focus-ring underline">
              Criar categoria
            </Link>
          </p>
        ) : (
          <CategoryChips
            label="Categoria"
            categories={options.map(({ category }) => category)}
            selectedId={topLevelId}
            onSelect={(id) => form.change('categoryId', id)}
          />
        )}
        {errors.categoryId && <span className="type-note text-alert">{errors.categoryId}</span>}
      </div>

      {/* Campo próprio, como os demais: rótulo em cima e as opções da categoria escolhida */}
      {topLevel && subcategories.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="type-label">Subcategoria</span>
          <CategoryChips
            label={`Subcategoria de ${topLevel.name}`}
            categories={subcategories}
            selectedId={values.categoryId === topLevel.id ? null : values.categoryId}
            // Tocar de novo na subcategoria marcada volta para a categoria
            onSelect={(id) =>
              form.change('categoryId', id === values.categoryId ? topLevel.id : id)
            }
          />
        </div>
      )}
    </>
  );
}
