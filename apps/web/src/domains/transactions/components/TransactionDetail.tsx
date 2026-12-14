'use client';

import { formatDate, isIsoDate } from '@repo/shared';
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import { TagChips } from '@/domains/tags/components/TagChips';
import { TagInput } from '@/domains/tags/components/TagInput';
import type { Tag } from '@/domains/tags/services/tags';
import { CategoryHistory } from '@/domains/transactions/components/CategoryHistory';
import { TypeToggle } from '@/domains/transactions/components/TypeToggle';
import { useDeleteTransaction } from '@/domains/transactions/hooks/useDeleteTransaction';
import {
  useEditTransactionForm,
  type EditTransactionFormState,
} from '@/domains/transactions/hooks/useEditTransactionForm';
import { useTransactionDetail } from '@/domains/transactions/hooks/useTransactionDetail';
import type { TransactionDetail as Detail } from '@/domains/transactions/services/transactions';
import { categoryOptions } from '@/domains/transactions/utils/category-options';
import { activeAccountsInOrder } from '@/domains/transactions/utils/default-account';
import { formatTypedAmount } from '@/shared/utils/amount-input';
import { TRANSFER_LABEL } from '@/domains/transactions/utils/transaction-display';
import { Button } from '@/shared/components/Button';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { ChevronDownIcon, CloseIcon } from '@/shared/components/icons';
import { isNotFoundError } from '@/shared/lib/not-found';
import { cn } from '@/shared/utils/cn';

export const DETAIL_MESSAGES = {
  loading: 'Carregando transação…',
  loadError: 'Não foi possível abrir a transação.',
  confirmDelete: 'Excluir esta transação? Não dá para desfazer.',
  confirmDeleteTransfer:
    'Excluir esta transferência? As duas contas voltam ao saldo anterior. Não dá para desfazer.',
  confirmDiscard: 'Descartar as alterações?',
  deleteError: 'Não foi possível excluir. Tente de novo.',
} as const;

// Pedido de sair (fechar ou abrir outra linha): com alteração pendente, pergunta antes
export type TransactionDetailHandle = { requestLeave: (leave: () => void) => void };

type TransactionDetailProps = {
  id: string;
  // Ausentes enquanto carregam: o detalhe espera por elas para montar as listas
  accounts: Account[] | undefined;
  categories: Category[] | undefined;
  // Só sugestões do campo de tags: o detalhe não espera por elas
  knownTags: Tag[];
  isDesktop: boolean;
  titleId: string;
  onClose: () => void;
  // Excluída: fecha sem perguntar
  onDeleted: () => void;
  // 404 (excluída em outra aba, de outro usuário): o detalhe some sem erro
  onNotFound: () => void;
  ref?: Ref<TransactionDetailHandle>;
};

// O conteúdo do painel (desktop) e da tela cheia (celular), conforme o Transacoes.dc.html
export function TransactionDetail({
  id,
  accounts,
  categories,
  titleId,
  isDesktop,
  onClose,
  onNotFound,
  ...props
}: TransactionDetailProps) {
  const query = useTransactionDetail(id);
  const isNotFound = isNotFoundError(query.error);
  // A tela passa uma função nova a cada render; o efeito só depende do 404
  const onNotFoundRef = useRef(onNotFound);
  useEffect(() => {
    onNotFoundRef.current = onNotFound;
  });

  useEffect(() => {
    if (isNotFound) onNotFoundRef.current();
  }, [isNotFound]);

  if (query.isError && !isNotFound) {
    return (
      <StateFrame titleId={titleId} isDesktop={isDesktop} onClose={onClose}>
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">{DETAIL_MESSAGES.loadError}</p>
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        </div>
      </StateFrame>
    );
  }

  if (!query.data || !accounts || !categories) {
    return (
      <StateFrame titleId={titleId} isDesktop={isDesktop} onClose={onClose}>
        <p role="status" className="type-body text-muted">
          {DETAIL_MESSAGES.loading}
        </p>
      </StateFrame>
    );
  }

  // A chave recomeça o formulário ao trocar de transação
  return (
    <DetailForm
      key={id}
      detail={query.data}
      accounts={accounts}
      categories={categories}
      titleId={titleId}
      isDesktop={isDesktop}
      onClose={onClose}
      {...props}
    />
  );
}

type DetailFormProps = Omit<
  TransactionDetailProps,
  'id' | 'onNotFound' | 'accounts' | 'categories'
> & {
  detail: Detail;
  accounts: Account[];
  categories: Category[];
};

type Step = 'edit' | 'confirm-delete' | 'confirm-discard';

function DetailForm({
  detail,
  accounts,
  categories,
  knownTags,
  isDesktop,
  titleId,
  onClose,
  onDeleted,
  ref,
}: DetailFormProps) {
  const form = useEditTransactionForm(detail);
  const remove = useDeleteTransaction(detail.id);
  const [step, setStep] = useState<Step>('edit');
  const [deleteError, setDeleteError] = useState(false);
  const pendingLeave = useRef<(() => void) | null>(null);
  const { values, errors } = form;

  function requestLeave(leave: () => void) {
    if (!form.isDirty) {
      leave();
      return;
    }
    pendingLeave.current = leave;
    setStep('confirm-discard');
  }

  useImperativeHandle(ref, () => ({ requestLeave }));

  async function confirmDelete() {
    setDeleteError(false);
    try {
      await remove.mutateAsync();
    } catch {
      setDeleteError(true);
      return;
    }
    onDeleted();
  }

  function discard() {
    const leave = pendingLeave.current;
    pendingLeave.current = null;
    form.reset();
    setStep('edit');
    leave?.();
  }

  const accountOptions = accountOptionsFor(accounts, detail.account);
  // Transferência: sem tipo, categoria nem histórico; a conta vira De e Para
  const transfer = detail.type === 'TRANSFER' ? detail : null;
  const destinationOptions = transfer ? accountOptionsFor(accounts, transfer.toAccount) : [];
  const selectedCategory = categories.find((category) => category.id === values.categoryId);
  const busy = form.pending || remove.isPending;

  return (
    <form
      noValidate
      aria-labelledby={titleId}
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
      className="flex min-h-full flex-col"
    >
      {!isDesktop && (
        <DialogHeader
          title={transfer ? TRANSFER_LABEL : 'Transação'}
          titleId={titleId}
          cancelLabel="Voltar"
          onCancel={() => requestLeave(onClose)}
          mobileAction={
            form.isDirty && step === 'edit' ? (
              <button
                type="submit"
                disabled={busy}
                className="focus-ring flex h-11 items-center px-3 font-medium"
              >
                Salvar
              </button>
            ) : null
          }
        />
      )}

      <div className="flex flex-1 flex-col gap-5.5 px-5 py-5 md:px-7">
        <div className="flex items-center justify-between gap-3">
          {isDesktop && (
            <h2 id={titleId} className="sr-only">
              Detalhes da transação
            </h2>
          )}
          <p className="flex min-w-0 flex-wrap items-center gap-x-1 text-[13px] text-muted">
            <DateInput form={form} />
            <span aria-hidden="true">·</span>
            <span className="truncate">{transfer ? TRANSFER_LABEL : detail.account.name}</span>
          </p>
          {isDesktop && (
            <button
              type="button"
              aria-label="Fechar detalhes"
              onClick={() => requestLeave(onClose)}
              className="focus-ring flex size-8 flex-none items-center justify-center"
            >
              <CloseIcon size={16} strokeWidth={1.8} />
            </button>
          )}
        </div>
        {errors.date && <FieldError message={errors.date} />}

        {!transfer && <TypeToggle value={values.type} onChange={form.changeType} />}

        <div className="flex flex-col gap-1.5">
          <label className="sr-only" htmlFor="detail-description">
            Descrição
          </label>
          <input
            id="detail-description"
            value={values.description}
            placeholder="Descrição"
            aria-invalid={errors.description ? true : undefined}
            onChange={(event) => form.change('description', event.target.value)}
            className={cn(INLINE_INPUT, 'text-[18px]')}
          />
          {errors.description && <FieldError message={errors.description} />}

          <div className="flex items-baseline gap-2">
            <span
              aria-hidden="true"
              className={cn(
                'type-figure text-[40px] leading-[1.1]',
                values.type === 'INCOME' && 'text-positive',
                transfer && 'text-muted',
              )}
            >
              {AMOUNT_PREFIXES[values.type]}
            </span>
            <label className="sr-only" htmlFor="detail-amount">
              Valor
            </label>
            <input
              id="detail-amount"
              inputMode="numeric"
              value={values.amount}
              aria-invalid={errors.amount ? true : undefined}
              onChange={(event) => form.change('amount', formatTypedAmount(event.target.value))}
              className={cn(
                INLINE_INPUT,
                'type-figure min-w-0 flex-1 text-[40px] leading-[1.1]',
                values.type === 'INCOME' && 'text-positive',
                transfer && 'text-muted',
              )}
            />
          </div>
          {errors.amount && <FieldError message={errors.amount} />}
        </div>

        <div className="flex flex-col gap-3.5">
          {values.type === 'TRANSFER' ? (
            <TransferAccountFields
              form={form}
              originOptions={accountOptions}
              destinationOptions={destinationOptions}
            />
          ) : (
            <>
              <PanelField label="Categoria" htmlFor="detail-category" error={errors.categoryId}>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-2 -translate-y-1/2"
                  style={{ backgroundColor: selectedCategory?.color }}
                />
                <select
                  id="detail-category"
                  value={values.categoryId}
                  aria-invalid={errors.categoryId ? true : undefined}
                  onChange={(event) => form.change('categoryId', event.target.value)}
                  className={cn(PANEL_SELECT, 'pl-7')}
                >
                  {values.categoryId === '' && (
                    <option value="" disabled>
                      Escolha uma categoria
                    </option>
                  )}
                  {categoryOptions(categories, values.type).map(({ category, subcategories }) => [
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>,
                    ...subcategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {category.name} › {sub.name}
                      </option>
                    )),
                  ])}
                </select>
              </PanelField>

              <PanelField label="Conta" htmlFor="detail-account" error={errors.accountId}>
                <select
                  id="detail-account"
                  value={values.accountId}
                  aria-invalid={errors.accountId ? true : undefined}
                  onChange={(event) => form.change('accountId', event.target.value)}
                  className={PANEL_SELECT}
                >
                  {accountOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </PanelField>
            </>
          )}

          <TagsField form={form} knownTags={knownTags} />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="detail-note" className="text-[13px] text-muted">
              Nota
            </label>
            <textarea
              id="detail-note"
              rows={3}
              value={values.note}
              placeholder="Adicionar uma nota…"
              aria-invalid={errors.note ? true : undefined}
              onChange={(event) => form.change('note', event.target.value)}
              className={cn(
                'focus-ring resize-y border bg-paper px-3 py-2.5 text-ink placeholder:text-muted',
                errors.note ? 'border-alert' : 'border-line',
              )}
            />
            {errors.note && <FieldError message={errors.note} />}
          </div>
        </div>

        {detail.type !== 'TRANSFER' && <CategoryHistory history={detail.categoryHistory} />}

        {form.submitError && (
          <p role="alert" className="type-note text-alert">
            {form.submitError}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-2.5">
          {step === 'confirm-delete' && (
            <Confirmation
              message={
                transfer ? DETAIL_MESSAGES.confirmDeleteTransfer : DETAIL_MESSAGES.confirmDelete
              }
              cancelLabel="Cancelar"
              confirmLabel={remove.isPending ? 'Excluindo…' : 'Excluir'}
              disabled={busy}
              onCancel={() => {
                setDeleteError(false);
                setStep('edit');
              }}
              onConfirm={() => void confirmDelete()}
            />
          )}
          {step === 'confirm-discard' && (
            <Confirmation
              message={DETAIL_MESSAGES.confirmDiscard}
              cancelLabel="Continuar editando"
              confirmLabel="Descartar"
              disabled={busy}
              onCancel={() => {
                pendingLeave.current = null;
                setStep('edit');
              }}
              onConfirm={discard}
            />
          )}
          {deleteError && (
            <p role="alert" className="type-note text-alert">
              {DETAIL_MESSAGES.deleteError}
            </p>
          )}
          {step === 'edit' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setStep('confirm-delete')}
                className={cn(FOOTER_SECONDARY, 'text-alert')}
              >
                Excluir
              </button>
              {form.isDirty && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={form.reset}
                    className={FOOTER_SECONDARY}
                  >
                    Cancelar
                  </button>
                  <button type="submit" disabled={busy} className={FOOTER_PRIMARY}>
                    {form.pending ? 'Salvando…' : 'Salvar'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}

// A transferência mostra "⇄", como no extrato; o tipo dela não muda pelo detalhe
const AMOUNT_PREFIXES = { EXPENSE: '−R$', INCOME: '+R$', TRANSFER: '⇄ R$' } as const;

type AccountOption = { id: string; label: string };

// De e Para no lugar de Categoria e Conta; o destino não oferece a origem
function TransferAccountFields({
  form,
  originOptions,
  destinationOptions,
}: {
  form: EditTransactionFormState;
  originOptions: AccountOption[];
  destinationOptions: AccountOption[];
}) {
  const { values, errors } = form;

  return (
    <>
      <PanelField label="De" htmlFor="detail-from" error={errors.accountId}>
        <select
          id="detail-from"
          value={values.accountId}
          aria-invalid={errors.accountId ? true : undefined}
          onChange={(event) => form.change('accountId', event.target.value)}
          className={PANEL_SELECT}
        >
          {originOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </PanelField>

      <PanelField label="Para" htmlFor="detail-to" error={errors.toAccountId}>
        <select
          id="detail-to"
          value={values.toAccountId}
          aria-invalid={errors.toAccountId ? true : undefined}
          onChange={(event) => form.change('toAccountId', event.target.value)}
          className={PANEL_SELECT}
        >
          {values.toAccountId === '' && (
            <option value="" disabled>
              Escolha uma conta
            </option>
          )}
          {destinationOptions
            .filter((option) => option.id !== values.accountId)
            .map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
        </select>
      </PanelField>
    </>
  );
}

// Campo com a aparência do texto do artboard; a borda só aparece no foco
const INLINE_INPUT =
  'w-full border border-transparent bg-transparent px-0 text-ink outline-none focus-visible:border-ink placeholder:text-muted';

const PANEL_SELECT =
  'focus-ring h-10 w-full appearance-none border border-line bg-paper pr-9 pl-3 text-ink';

// Uma cor de fundo por botão: o cn não resolve conflito de classes e a ordem do CSS decidiria
// Largura pelo texto, sem quebrar: "Continuar editando" não cabe em metade do painel
const FOOTER_BUTTON =
  'focus-ring h-10 flex-auto border px-3 whitespace-nowrap disabled:cursor-not-allowed';
const FOOTER_SECONDARY = cn(
  FOOTER_BUTTON,
  'border-line bg-paper hover:bg-surface disabled:text-muted',
);
const FOOTER_PRIMARY = cn(FOOTER_BUTTON, 'border-ink bg-ink text-paper disabled:opacity-60');
const FOOTER_DANGER = cn(FOOTER_BUTTON, 'border-alert bg-alert text-paper disabled:opacity-60');

// A data do cabeçalho ("21 nov 2026") abre o seletor do sistema
function DateInput({ form }: { form: EditTransactionFormState }) {
  const { date } = form.values;
  return (
    <label className="focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink relative cursor-pointer">
      <span>{isIsoDate(date) ? formatDate(date, 'shortDayMonthYear') : 'Data'}</span>
      <input
        type="date"
        aria-label="Data"
        value={date}
        aria-invalid={form.errors.date ? true : undefined}
        onChange={(event) => form.change('date', event.target.value)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </label>
  );
}

// Etiquetas e "+ tag", como no artboard; o "+ tag" abre o campo com sugestões
function TagsField({ form, knownTags }: { form: EditTransactionFormState; knownTags: Tag[] }) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { values, errors } = form;

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  if (editing) {
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor="detail-tags" className="text-[13px] text-muted">
          Tags
        </label>
        <TagInput
          id="detail-tags"
          inputRef={inputRef}
          value={values.tags}
          tags={knownTags}
          error={errors.tags}
          onChange={(tags) => form.change('tags', tags)}
        />
      </div>
    );
  }

  return (
    <div role="group" aria-labelledby="detail-tags-label" className="flex flex-col gap-1.5">
      <span id="detail-tags-label" className="text-[13px] text-muted">
        Tags
      </span>
      <div className="flex flex-wrap gap-1.5">
        <TagChips
          tags={values.tags.map((name) => ({ name }))}
          onRemove={(name) =>
            form.change(
              'tags',
              values.tags.filter((tag) => tag !== name),
            )
          }
        />
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="focus-ring h-7.5 border border-dashed border-mist bg-surface px-2.5 text-[13px] text-muted"
        >
          + tag
        </button>
      </div>
    </div>
  );
}

function PanelField({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] text-muted">
        {label}
      </label>
      <div className="relative">
        {children}
        <span className="pointer-events-none absolute top-1/2 right-3 flex -translate-y-1/2">
          <ChevronDownIcon size={14} strokeWidth={1.8} />
        </span>
      </div>
      {error && <FieldError message={error} />}
    </div>
  );
}

function FieldError({ message }: { message: string }) {
  return <span className="type-note text-alert">{message}</span>;
}

function Confirmation({
  message,
  cancelLabel,
  confirmLabel,
  disabled,
  onCancel,
  onConfirm,
}: {
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  disabled: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div role="group" aria-label={message} className="flex flex-col gap-2.5">
      <p className="type-body">{message}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={disabled} onClick={onCancel} className={FOOTER_SECONDARY}>
          {cancelLabel}
        </button>
        <button type="button" disabled={disabled} onClick={onConfirm} className={FOOTER_DANGER}>
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}

// Ativas na ordem de Contas; a arquivada atual continua escolhível, marcada
function accountOptionsFor(accounts: Account[], current: Detail['account']) {
  const options = activeAccountsInOrder(accounts).map(({ id, name }) => ({ id, label: name }));
  if (!options.some((option) => option.id === current.id)) {
    options.push({
      id: current.id,
      label: current.archived ? `${current.name} (arquivada)` : current.name,
    });
  }
  return options;
}

function StateFrame({
  titleId,
  isDesktop,
  onClose,
  children,
}: {
  titleId: string;
  isDesktop: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col">
      {isDesktop ? (
        <div className="flex items-center justify-between px-7 pt-5">
          <h2 id={titleId} className="sr-only">
            Detalhes da transação
          </h2>
          <span />
          <button
            type="button"
            aria-label="Fechar detalhes"
            onClick={onClose}
            className="focus-ring flex size-8 items-center justify-center"
          >
            <CloseIcon size={16} strokeWidth={1.8} />
          </button>
        </div>
      ) : (
        <DialogHeader title="Transação" titleId={titleId} cancelLabel="Voltar" onCancel={onClose} />
      )}
      <div className="px-5 py-5 md:px-7">{children}</div>
    </div>
  );
}
