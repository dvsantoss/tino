'use client';

import { formatDate, monthKeyToDate, toCents, type MonthKey } from '@repo/shared';
import { isAxiosError } from 'axios';
import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react';

import { CategorySwatch } from '@/domains/budgets/components/CategorySwatch';
import { useSaveBudgets } from '@/domains/budgets/hooks/useBudgetMutations';
import {
  budgetFormSchema,
  toBudgetFormErrors,
  toBudgetItems,
  type BudgetFormErrors,
  type BudgetFormValues,
} from '@/domains/budgets/schemas/budget-form.schema';
import type { BudgetRow } from '@/domains/budgets/utils/budget-rows';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { controlA11yProps, controlClassName } from '@/shared/components/Field';
import { PlusIcon } from '@/shared/components/icons';
import { Money } from '@/shared/components/Money';
import { addToAmount, digitsToAmount, formatTypedAmount } from '@/shared/utils/amount-input';

// Cada toque no "+" soma R$ 10
const STEP_CENTS = 1000;

const MESSAGES = {
  saveError: 'Não foi possível salvar. Tente de novo.',
  confirmDiscard: 'Descartar as alterações?',
  hint: 'Deixe em branco a categoria que fica sem orçamento neste mês.',
} as const;

type BudgetFormDialogProps = {
  open: boolean;
  // Muda a cada abertura, para o formulário começar do zero
  formKey: number;
  month: MonthKey;
  rows: BudgetRow[];
  // Categoria do "Definir orçamento"; sem ela, o foco vai para a primeira
  focusCategoryId: string | null;
  canCopy: boolean;
  onCopy: () => void;
  onClose: () => void;
};

type BudgetFormHandle = { requestLeave: () => boolean };

export function BudgetFormDialog({ open, formKey, onClose, ...formProps }: BudgetFormDialogProps) {
  const titleId = useId();
  const formRef = useRef<BudgetFormHandle>(null);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      onCancel={(event) => {
        if (formRef.current && !formRef.current.requestLeave()) event.preventDefault();
      }}
    >
      <BudgetForm key={formKey} ref={formRef} titleId={titleId} onClose={onClose} {...formProps} />
    </Dialog>
  );
}

function initialValues(rows: BudgetRow[]): BudgetFormValues {
  return Object.fromEntries(
    rows.map(({ category, amount }) => [
      category.id,
      amount === null ? '' : digitsToAmount(String(amount)),
    ]),
  );
}

function liveTotal(values: BudgetFormValues): number {
  return Object.values(values).reduce((sum, text) => {
    const cents = toCents(text);
    return cents !== null && cents > 0 ? sum + cents : sum;
  }, 0);
}

function saveErrorMessage(error: unknown): string {
  const message = isAxiosError<{ message?: string }>(error) && error.response?.data?.message;
  const status = isAxiosError(error) ? error.response?.status : undefined;
  return message && (status === 400 || status === 404) ? message : MESSAGES.saveError;
}

type BudgetFormProps = Omit<BudgetFormDialogProps, 'open' | 'formKey'> & {
  ref: Ref<BudgetFormHandle>;
  titleId: string;
};

function BudgetForm({
  ref,
  titleId,
  month,
  rows,
  focusCategoryId,
  canCopy,
  onCopy,
  onClose,
}: BudgetFormProps) {
  const [initial] = useState(() => initialValues(rows));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<BudgetFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const save = useSaveBudgets();
  const fieldsId = useId();

  const dirty = Object.keys(values).some((id) => values[id]!.trim() !== initial[id]!.trim());
  const focusId = focusCategoryId ?? rows[0]?.category.id;

  function changeAmount(categoryId: string, amount: string) {
    setValues((current) => ({ ...current, [categoryId]: amount }));
  }

  // Sair com alteração pendente pergunta antes; true = pode sair já
  function requestLeave(): boolean {
    if (!dirty) return true;
    setConfirmingDiscard(true);
    return false;
  }

  useImperativeHandle(ref, () => ({ requestLeave }));

  // Depois do showModal, que põe o foco no primeiro controle do modal
  useEffect(() => {
    if (!focusId) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(`${fieldsId}-${focusId}`)?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, [fieldsId, focusId]);

  function cancel() {
    if (requestLeave()) onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const parsed = budgetFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toBudgetFormErrors(parsed.error));
      return;
    }
    setErrors({});

    try {
      await save.mutateAsync([{ month, budgets: toBudgetItems(parsed.data) }]);
      onClose();
    } catch (error) {
      setSubmitError(saveErrorMessage(error));
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="flex h-full flex-col"
    >
      <DialogHeader
        title={`Orçamento de ${formatDate(monthKeyToDate(month), 'monthYear')}`}
        titleId={titleId}
        onCancel={cancel}
        mobileAction={
          <button
            type="submit"
            disabled={save.isPending}
            className="focus-ring flex h-11 items-center px-3 font-medium disabled:text-muted"
          >
            Salvar
          </button>
        }
      />

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-5 md:max-h-[60vh] md:px-6">
        <Button className="self-start md:hidden" disabled={!canCopy} onClick={onCopy}>
          Copiar do mês anterior
        </Button>
        <p className="type-body text-prose">{MESSAGES.hint}</p>

        <ul className="flex flex-col">
          {rows.map(({ category, committed }) => {
            const fieldId = `${fieldsId}-${category.id}`;
            const errorId = `${fieldId}-error`;
            const error = errors[category.id];
            return (
              <li
                key={category.id}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,212px)] items-start gap-x-3 gap-y-1.5 border-b border-surface-active py-2.5"
              >
                <label htmlFor={fieldId} className="flex h-10.5 items-center gap-2.5">
                  <CategorySwatch color={category.color} className="size-2.5" />
                  {category.name}
                </label>
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <input
                      id={fieldId}
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0,00"
                      value={values[category.id] ?? ''}
                      onChange={(event) =>
                        changeAmount(category.id, formatTypedAmount(event.target.value))
                      }
                      className={controlClassName(error, 'type-data min-w-0 flex-1 text-right')}
                      {...controlA11yProps(error, errorId)}
                    />
                    <button
                      type="button"
                      aria-label={`Somar R$ 10 em ${category.name}`}
                      onClick={() =>
                        changeAmount(
                          category.id,
                          addToAmount(values[category.id] ?? '', STEP_CENTS),
                        )
                      }
                      className="focus-ring flex size-10.5 shrink-0 items-center justify-center rounded-full border border-surface-active text-ink transition-colors hover:bg-surface active:bg-surface-active"
                    >
                      <PlusIcon size={16} strokeWidth={1.8} />
                    </button>
                  </div>
                  {committed > 0 && (
                    <span className="type-note text-muted">
                      já comprometido: <Money cents={committed} />
                    </span>
                  )}
                  {error && (
                    <span id={errorId} className="type-note text-alert">
                      {error}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {submitError && (
          <p role="alert" className="type-note text-alert">
            {submitError}
          </p>
        )}
      </div>

      {/* Fora da área rolável, para a pergunta nunca ficar escondida no fim da lista */}
      {confirmingDiscard && (
        <div
          role="group"
          aria-label={MESSAGES.confirmDiscard}
          className="flex flex-col gap-2.5 border-t border-line px-5 py-4 md:px-6"
        >
          <p className="type-body">{MESSAGES.confirmDiscard}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setConfirmingDiscard(false)}>Continuar editando</Button>
            <Button variant="primary" onClick={onClose}>
              Descartar
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-6 py-4 max-md:hidden">
        <span className="type-note text-muted">
          Total: <Money cents={liveTotal(values)} />
        </span>
        <div className="flex gap-2">
          <Button size="lg" onClick={cancel}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={save.isPending}>
            Salvar
          </Button>
        </div>
      </div>
    </form>
  );
}
