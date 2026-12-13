'use client';

import { useId, useState, type FormEvent } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import { CheckboxRow, toggle } from '@/domains/transactions/components/filters/FilterFieldset';
import { Button } from '@/shared/components/Button';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { Dialog } from '@/shared/components/Dialog';

type AccountFilterDialogProps = {
  open: boolean;
  // Só as ativas, na ordem da tela Contas
  accounts: Account[];
  // Vazio = todas as contas
  selected: string[];
  onApply: (accountIds: string[]) => void;
  onClose: () => void;
};

export function AccountFilterDialog({ open, onClose, ...props }: AccountFilterDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      {/* Desmonta ao fechar: cada abertura parte do filtro aplicado */}
      {open && <AccountForm {...props} titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

type AccountFormProps = Omit<AccountFilterDialogProps, 'open'> & { titleId: string };

function AccountForm({ accounts, selected, onApply, onClose, titleId }: AccountFormProps) {
  const [draft, setDraft] = useState<string[]>(selected);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Marcar todas é o mesmo que não filtrar
    onApply(draft.length === accounts.length ? [] : draft);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex h-full flex-col">
      <DialogHeader
        title="Contas"
        titleId={titleId}
        onCancel={onClose}
        mobileAction={
          <button type="submit" className="focus-ring flex h-11 items-center px-3 font-medium">
            Aplicar
          </button>
        }
      />
      <fieldset className="flex min-w-0 flex-1 flex-col gap-2.5 px-5 py-5 md:px-6">
        <legend className="sr-only">Contas da visão geral</legend>
        <CheckboxRow
          label="Todas as contas"
          checked={draft.length === 0}
          onChange={(checked) => checked && setDraft([])}
        />
        {accounts.map((account) => (
          <CheckboxRow
            key={account.id}
            label={account.name}
            checked={draft.includes(account.id)}
            onChange={(checked) => setDraft(toggle(draft, account.id, checked))}
          />
        ))}
      </fieldset>
      <div className="flex justify-end gap-2 border-t border-line bg-surface px-5 py-4 max-md:hidden md:px-6">
        <Button size="lg" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" size="lg">
          Aplicar
        </Button>
      </div>
    </form>
  );
}
