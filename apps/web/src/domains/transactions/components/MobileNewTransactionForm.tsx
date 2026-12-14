'use client';

import { TRANSACTION_TYPES, type EntryType } from '@repo/shared';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import { TagInput } from '@/domains/tags/components/TagInput';
import type { Tag } from '@/domains/tags/services/tags';
import {
  cannotTransfer,
  destinationAccounts,
  NO_CATEGORY_MESSAGES,
  NOT_ENOUGH_ACCOUNTS_MESSAGE,
} from '@/domains/transactions/components/NewTransactionForm';
import { TypeToggle } from '@/domains/transactions/components/TypeToggle';
import type { NewTransactionFormState } from '@/domains/transactions/hooks/useNewTransactionForm';
import { categoryLabel, categoryOptions } from '@/domains/transactions/utils/category-options';
import {
  formatDateRow,
  quickDates,
  type QuickDate,
} from '@/domains/transactions/utils/quick-dates';
import { BACKSPACE_KEY, KEYPAD_KEYS, pressKeyOnAmount } from '@/domains/transactions/utils/keypad';
import { amountPrefix } from '@/domains/transactions/utils/transaction-display';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/components/icons';
import { Input } from '@/shared/components/Input';
import { cn } from '@/shared/utils/cn';

type Step = 'form' | 'category' | 'account' | 'toAccount' | 'date';

// Na transferência, a conta é a origem ("De")
function stepTitle(step: Exclude<Step, 'form'>, isTransfer: boolean): string {
  if (step === 'account') return isTransfer ? 'De' : 'Conta';
  return { category: 'Categoria', toAccount: 'Para', date: 'Data' }[step];
}

const FORM_TITLES = { EXPENSE: 'Nova despesa', INCOME: 'Nova receita', TRANSFER: 'Transferência' };

const QUICK_DATES: QuickDate[] = ['today', 'yesterday'];

type MobileNewTransactionFormProps = {
  form: NewTransactionFormState;
  accounts: Account[];
  categories: Category[];
  knownTags: Tag[];
  titleId: string;
  onCancel: () => void;
};

// Tela cheia do MobileNovaTransacao.dc.html, sem a linha Parcelas; cada linha abre um passo.
// Na transferência, Categoria e Conta viram De e Para
export function MobileNewTransactionForm({
  form,
  accounts,
  categories,
  knownTags,
  titleId,
  onCancel,
}: MobileNewTransactionFormProps) {
  const [step, setStep] = useState<Step>('form');
  const back = () => setStep('form');
  const { values, errors } = form;
  const isTransfer = values.type === 'TRANSFER';

  if (step !== 'form') {
    return (
      <div className="flex h-full flex-col">
        <StepHeader title={stepTitle(step, isTransfer)} titleId={titleId} onBack={back} />
        <div className="flex-1 overflow-y-auto">
          {step === 'category' && values.type !== 'TRANSFER' && (
            <CategoryStep
              form={form}
              type={values.type}
              categories={categories}
              onPick={(id) => {
                form.change('categoryId', id);
                back();
              }}
            />
          )}
          {step === 'account' && (
            <OptionList>
              {accounts.map((account) => (
                <OptionRow
                  key={account.id}
                  selected={account.id === form.values.accountId}
                  onClick={() => {
                    form.change('accountId', account.id);
                    back();
                  }}
                >
                  {account.name}
                </OptionRow>
              ))}
            </OptionList>
          )}
          {step === 'toAccount' && (
            <OptionList>
              {destinationAccounts(accounts, values.accountId).map((account) => (
                <OptionRow
                  key={account.id}
                  selected={account.id === values.toAccountId}
                  onClick={() => {
                    form.change('toAccountId', account.id);
                    back();
                  }}
                >
                  {account.name}
                </OptionRow>
              ))}
            </OptionList>
          )}
          {step === 'date' && (
            <DateStep
              form={form}
              onPick={(date) => {
                form.change('date', date);
                back();
              }}
            />
          )}
        </div>
      </div>
    );
  }

  const isIncome = values.type === 'INCOME';
  const blocked = cannotTransfer(values.type, accounts);
  const selectedCategory = categories.find((category) => category.id === values.categoryId);
  const selectedAccount = accounts.find((account) => account.id === values.accountId);
  const selectedDestination = accounts.find((account) => account.id === values.toAccountId);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      className="flex h-full flex-col"
    >
      <DialogHeader
        title={FORM_TITLES[values.type]}
        titleId={titleId}
        onCancel={onCancel}
        mobileAction={
          <button
            type="submit"
            disabled={form.pending || blocked}
            className="focus-ring flex h-11 items-center px-3 font-medium disabled:text-muted"
          >
            Salvar
          </button>
        }
      />

      <div className="px-5 pt-3">
        <TypeToggle
          value={values.type}
          onChange={form.changeType}
          types={TRANSACTION_TYPES}
          className="text-[13px]"
        />
      </div>

      <div className="flex flex-col items-center gap-1 border-b border-line px-5 pt-5.5 pb-4.5">
        <div aria-live="polite" className="flex items-baseline gap-1.5">
          <span className="sr-only">Valor</span>
          <span aria-hidden="true" className="type-figure text-[22px] text-muted">
            {amountPrefix(values.type)}
          </span>
          <span
            className={cn(
              'type-figure text-[56px]',
              !values.amount ? 'text-mist' : isIncome ? 'text-positive' : 'text-ink',
            )}
          >
            {values.amount || '0,00'}
          </span>
        </div>
        {errors.amount && <span className="type-note text-alert">{errors.amount}</span>}
        <input
          name="description"
          aria-label="Descrição"
          placeholder="Descrição"
          autoComplete="off"
          value={values.description}
          onChange={(event) => form.change('description', event.target.value)}
          className="focus-ring type-note w-full bg-transparent text-center text-muted placeholder:text-muted"
        />
        {errors.description && <span className="type-note text-alert">{errors.description}</span>}
      </div>

      <div className="flex flex-col">
        {blocked && (
          <p className="type-body border-b border-surface-active px-5 py-4 text-prose">
            {NOT_ENOUGH_ACCOUNTS_MESSAGE}{' '}
            <Link href="/contas" className="focus-ring underline">
              Criar conta
            </Link>
          </p>
        )}
        {isTransfer && !blocked && (
          <>
            <RowButton label="De" error={errors.accountId} onClick={() => setStep('account')}>
              {selectedAccount?.name ?? <span className="text-muted">Escolher</span>}
            </RowButton>
            <RowButton label="Para" error={errors.toAccountId} onClick={() => setStep('toAccount')}>
              {selectedDestination?.name ?? <span className="text-muted">Escolher</span>}
            </RowButton>
          </>
        )}
        {!isTransfer && (
          <>
            <RowButton
              label="Categoria"
              error={errors.categoryId}
              onClick={() => setStep('category')}
            >
              {selectedCategory ? (
                <>
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0"
                    style={{ backgroundColor: selectedCategory.color }}
                  />
                  {categoryLabel(categories, selectedCategory.id)}
                </>
              ) : (
                <span className="text-muted">Escolher</span>
              )}
            </RowButton>
            <RowButton label="Conta" error={errors.accountId} onClick={() => setStep('account')}>
              {selectedAccount?.name ?? <span className="text-muted">Escolher</span>}
            </RowButton>
          </>
        )}
        <RowButton label="Data" error={errors.date} onClick={() => setStep('date')}>
          {formatDateRow(values.date)}
        </RowButton>
        <div className="border-b border-surface-active px-5 py-3">
          <TagInput
            label="Tags"
            value={values.tags}
            tags={knownTags}
            error={errors.tags}
            onChange={(tags) => form.change('tags', tags)}
          />
        </div>
      </div>

      {form.submitError && (
        <p role="alert" className="type-note px-5 pt-3 text-alert">
          {form.submitError}
        </p>
      )}

      <div className="mt-auto grid grid-cols-3 gap-px border-t border-line bg-line">
        {KEYPAD_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === BACKSPACE_KEY ? 'Apagar' : key}
            onClick={() => form.change('amount', pressKeyOnAmount(values.amount, key))}
            className="focus-ring h-15.5 bg-paper font-mono text-[24px] text-ink"
          >
            {key}
          </button>
        ))}
      </div>
      <div className="h-6 bg-paper" />
    </form>
  );
}

function StepHeader({
  title,
  titleId,
  onBack,
}: {
  title: string;
  titleId: string;
  onBack: () => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-line px-2 py-1.5">
      <button
        type="button"
        onClick={onBack}
        className="focus-ring flex h-11 items-center gap-1 justify-self-start px-3 text-muted"
      >
        <ChevronLeftIcon size={14} strokeWidth={1.8} />
        Voltar
      </button>
      <h2 id={titleId} className="type-section-title">
        {title}
      </h2>
    </div>
  );
}

function RowButton({
  label,
  error,
  onClick,
  children,
}: {
  label: string;
  error?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="focus-ring flex h-13 items-center justify-between gap-3 border-b border-surface-active bg-paper px-5 text-left text-ink"
      >
        <span className="type-label">{label}</span>
        <span className="flex items-center gap-2">
          {children}
          <ChevronRightIcon size={14} strokeWidth={1.8} />
        </span>
      </button>
      {error && <span className="type-note px-5 pt-1 text-alert">{error}</span>}
    </>
  );
}

function OptionList({ children }: { children: ReactNode }) {
  return <div className="flex flex-col">{children}</div>;
}

function OptionRow({
  selected,
  indent = false,
  label,
  onClick,
  children,
}: {
  selected: boolean;
  indent?: boolean;
  // Nome completo para o leitor de tela quando o texto visível não basta ("Lazer › Shows")
  label?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'focus-ring flex h-13 items-center gap-2 border-b border-surface-active px-5 text-left',
        indent && 'pl-10',
        selected ? 'bg-ink text-paper' : 'bg-paper text-ink',
      )}
    >
      {children}
    </button>
  );
}

function CategoryStep({
  form,
  type,
  categories,
  onPick,
}: {
  form: NewTransactionFormState;
  type: EntryType;
  categories: Category[];
  onPick: (id: string) => void;
}) {
  const options = categoryOptions(categories, type);

  if (options.length === 0) {
    return (
      <p className="type-body px-5 py-5 text-prose">
        {NO_CATEGORY_MESSAGES[type]}{' '}
        <Link href="/categorias" className="focus-ring underline">
          Criar categoria
        </Link>
      </p>
    );
  }

  return (
    <OptionList>
      {options.flatMap(({ category, subcategories }) => [
        <OptionRow
          key={category.id}
          selected={category.id === form.values.categoryId}
          onClick={() => onPick(category.id)}
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0"
            style={{ backgroundColor: category.color }}
          />
          {category.name}
        </OptionRow>,
        ...subcategories.map((subcategory) => (
          <OptionRow
            key={subcategory.id}
            indent
            label={`${category.name} › ${subcategory.name}`}
            selected={subcategory.id === form.values.categoryId}
            onClick={() => onPick(subcategory.id)}
          >
            {subcategory.name}
          </OptionRow>
        )),
      ])}
    </OptionList>
  );
}

function DateStep({
  form,
  onPick,
}: {
  form: NewTransactionFormState;
  onPick: (date: string) => void;
}) {
  const dates = quickDates();

  return (
    <OptionList>
      {QUICK_DATES.map((option) => (
        <OptionRow
          key={option}
          selected={form.values.date === dates[option]}
          onClick={() => onPick(dates[option])}
        >
          {formatDateRow(dates[option])}
        </OptionRow>
      ))}
      <div className="px-5 py-4">
        <Input
          type="date"
          label="Outra data"
          value={form.values.date}
          onChange={(event) => {
            if (event.target.value) onPick(event.target.value);
          }}
        />
      </div>
    </OptionList>
  );
}
