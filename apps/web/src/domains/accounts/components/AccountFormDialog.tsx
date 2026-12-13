'use client';

import { ACCOUNT_MESSAGES, ACCOUNT_TYPES, type AccountType } from '@repo/shared';
import { isAxiosError } from 'axios';
import { useId, useState, type FormEvent, type ReactNode } from 'react';

import {
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from '@/domains/accounts/hooks/useAccountMutations';
import {
  accountFormSchema,
  toAccountFormErrors,
  type AccountFormErrors,
  type AccountFormValues,
} from '@/domains/accounts/schemas/account-form.schema';
import type { Account } from '@/domains/accounts/services/accounts';
import { ACCOUNT_TYPE_LABELS } from '@/domains/accounts/utils/account-groups';
import { formatBalanceInput, initialBalanceLabel } from '@/domains/accounts/utils/initial-balance';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { CloseIcon } from '@/shared/components/icons';
import { Input } from '@/shared/components/Input';
import { Select } from '@/shared/components/Select';
import { formatTypedSignedAmount } from '@/shared/utils/amount-input';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';
const DELETE_ERROR = 'Não foi possível excluir. Tente de novo.';

export type AccountFormTarget = { mode: 'create' } | { mode: 'edit'; account: Account };

type AccountFormDialogProps = {
  open: boolean;
  target: AccountFormTarget;
  // Muda a cada abertura, para o formulário começar do zero
  formKey: number;
  onClose: () => void;
};

export function AccountFormDialog({ open, target, formKey, onClose }: AccountFormDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <AccountForm key={formKey} target={target} titleId={titleId} onDone={onClose} />
    </Dialog>
  );
}

function initialValues(target: AccountFormTarget): AccountFormValues {
  if (target.mode === 'create') return { name: '', type: 'CHECKING', initialBalance: '' };
  const { name, type, initialBalance } = target.account;
  return { name, type, initialBalance: formatBalanceInput(type, initialBalance) };
}

function isConflict(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409;
}

type AccountFormProps = {
  target: AccountFormTarget;
  titleId: string;
  onDone: () => void;
};

function AccountForm({ target, titleId, onDone }: AccountFormProps) {
  const account = target.mode === 'edit' ? target.account : null;
  const [values, setValues] = useState(() => initialValues(target));
  const [errors, setErrors] = useState<AccountFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const deleteMutation = useDeleteAccount();
  const pending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  function change<Field extends keyof AccountFormValues>(
    field: Field,
    value: AccountFormValues[Field],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const parsed = accountFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toAccountFormErrors(parsed.error));
      return;
    }
    setErrors({});

    try {
      if (account) await updateMutation.mutateAsync({ id: account.id, payload: parsed.data });
      else await createMutation.mutateAsync(parsed.data);
      onDone();
    } catch (error) {
      // O único 409 do salvar é nome repetido
      if (isConflict(error)) setErrors({ name: ACCOUNT_MESSAGES.nameTaken });
      else setSubmitError(SAVE_ERROR);
    }
  }

  async function toggleArchived() {
    if (!account) return;
    setSubmitError(null);
    try {
      await updateMutation.mutateAsync({
        id: account.id,
        payload: { archived: !account.archived },
      });
      onDone();
    } catch {
      setSubmitError(SAVE_ERROR);
    }
  }

  if (account && confirmingDelete) {
    return (
      <DeleteConfirmation
        account={account}
        titleId={titleId}
        pending={pending}
        onBack={() => {
          deleteMutation.reset();
          setSubmitError(null);
          setConfirmingDelete(false);
        }}
        onDelete={() => deleteMutation.mutate(account.id, { onSuccess: onDone })}
        hasTransactions={isConflict(deleteMutation.error)}
        failed={deleteMutation.isError && !isConflict(deleteMutation.error)}
        onArchive={() => void toggleArchived()}
        archiveError={submitError}
      />
    );
  }

  const title = account ? 'Editar conta' : 'Nova conta';

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="flex h-full flex-col"
    >
      <DialogHeader
        title={title}
        titleId={titleId}
        onCancel={onDone}
        mobileAction={
          <button
            type="submit"
            disabled={pending}
            className="focus-ring flex h-11 items-center px-3 font-medium disabled:text-muted"
          >
            Salvar
          </button>
        }
      />

      <div className="flex flex-1 flex-col gap-4.5 overflow-y-auto px-5 py-5 md:px-6">
        <Input
          label="Nome"
          name="name"
          autoFocus
          autoComplete="off"
          value={values.name}
          error={errors.name}
          onChange={(event) => change('name', event.target.value)}
        />
        <Select
          label="Tipo"
          name="type"
          value={values.type}
          error={errors.type}
          onChange={(event) => change('type', event.target.value as AccountType)}
        >
          {ACCOUNT_TYPES.map((type) => (
            <option key={type} value={type}>
              {ACCOUNT_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
        <Input
          label={initialBalanceLabel(values.type)}
          name="initialBalance"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={values.initialBalance}
          error={errors.initialBalance}
          onChange={(event) =>
            change('initialBalance', formatTypedSignedAmount(event.target.value))
          }
        />
        {submitError && (
          <p role="alert" className="type-note text-alert">
            {submitError}
          </p>
        )}
      </div>

      <div
        className={
          account
            ? 'flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-5 py-4 md:px-6'
            : 'flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface px-6 py-4 max-md:hidden'
        }
      >
        {account && (
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled={pending} onClick={() => void toggleArchived()}>
              {account.archived ? 'Desarquivar' : 'Arquivar'}
            </Button>
            <Button size="lg" disabled={pending} onClick={() => setConfirmingDelete(true)}>
              Excluir
            </Button>
          </div>
        )}
        <div className="flex gap-2 max-md:hidden">
          <Button size="lg" onClick={onDone}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="lg" disabled={pending}>
            Salvar
          </Button>
        </div>
      </div>
    </form>
  );
}

type DialogHeaderProps = {
  title: string;
  titleId: string;
  onCancel: () => void;
  mobileAction?: ReactNode;
};

// Desktop: título e "×", como no Nova transação; celular: Cancelar · título · ação
function DialogHeader({ title, titleId, onCancel, mobileAction }: DialogHeaderProps) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-line px-2 py-1.5 md:flex md:justify-between md:px-6 md:py-4.5">
      <button
        type="button"
        onClick={onCancel}
        className="focus-ring flex h-11 items-center justify-self-start px-3 text-muted md:hidden"
      >
        Cancelar
      </button>
      <h2 id={titleId} className="type-section-title md:text-[20px]">
        {title}
      </h2>
      <div className="justify-self-end md:hidden">{mobileAction}</div>
      <button
        type="button"
        aria-label="Fechar"
        onClick={onCancel}
        className="focus-ring flex size-9 items-center justify-center max-md:hidden"
      >
        <CloseIcon size={16} strokeWidth={1.8} />
      </button>
    </div>
  );
}

type DeleteConfirmationProps = {
  account: Account;
  titleId: string;
  pending: boolean;
  hasTransactions: boolean;
  failed: boolean;
  archiveError: string | null;
  onBack: () => void;
  onDelete: () => void;
  onArchive: () => void;
};

function DeleteConfirmation({
  account,
  titleId,
  pending,
  hasTransactions,
  failed,
  archiveError,
  onBack,
  onDelete,
  onArchive,
}: DeleteConfirmationProps) {
  return (
    <div className="flex h-full flex-col">
      <DialogHeader title="Excluir conta" titleId={titleId} onCancel={onBack} />

      <div className="flex flex-1 flex-col gap-2 px-5 py-5 md:px-6">
        <p className="type-body font-medium">Excluir a conta {account.name}?</p>
        <p className="type-body text-prose">Essa ação não pode ser desfeita.</p>
        {hasTransactions && (
          <p role="alert" className="type-note text-alert">
            {ACCOUNT_MESSAGES.hasTransactions}
          </p>
        )}
        {(failed || archiveError) && (
          <p role="alert" className="type-note text-alert">
            {failed ? DELETE_ERROR : archiveError}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-4 md:px-6">
        <Button size="lg" onClick={onBack}>
          Cancelar
        </Button>
        {/* Já arquivada, não há o que oferecer além de voltar */}
        {hasTransactions && !account.archived && (
          <Button variant="primary" size="lg" disabled={pending} onClick={onArchive}>
            Arquivar
          </Button>
        )}
        {!hasTransactions && (
          <Button variant="primary" size="lg" disabled={pending} onClick={onDelete}>
            Excluir
          </Button>
        )}
      </div>
    </div>
  );
}
