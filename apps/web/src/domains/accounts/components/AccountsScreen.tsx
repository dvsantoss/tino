'use client';

import { useState, type ReactNode } from 'react';

import {
  AccountFormDialog,
  type AccountFormTarget,
} from '@/domains/accounts/components/AccountFormDialog';
import { AccountGroups } from '@/domains/accounts/components/AccountGroups';
import { ArchivedAccounts } from '@/domains/accounts/components/ArchivedAccounts';
import { useUpdateAccount } from '@/domains/accounts/hooks/useAccountMutations';
import { useAccounts } from '@/domains/accounts/hooks/useAccounts';
import type { Account } from '@/domains/accounts/services/accounts';
import { groupActiveAccounts } from '@/domains/accounts/utils/account-groups';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Topbar } from '@/shared/components/layout/Topbar';

export function AccountsScreen() {
  const accounts = useAccounts();
  const unarchive = useUpdateAccount();
  const [form, setForm] = useState<{ open: boolean; target: AccountFormTarget; key: number }>({
    open: false,
    target: { mode: 'create' },
    key: 0,
  });

  // O alvo continua montado ao fechar, para o conteúdo não sumir antes do diálogo
  function openForm(target: AccountFormTarget) {
    setForm((current) => ({ open: true, target, key: current.key + 1 }));
  }

  const newAccountButton = (
    <Button
      variant="primary"
      icon={<PlusIcon size={15} strokeWidth={1.8} />}
      onClick={() => openForm({ mode: 'create' })}
    >
      Nova conta
    </Button>
  );

  const selectAccount = (account: Account) => openForm({ mode: 'edit', account });

  return (
    <>
      <Topbar title="Contas" actions={newAccountButton} />

      <section aria-label="Lista de contas" className="px-5 pt-2 pb-7 md:px-8">
        {accounts.isPending && (
          <p role="status" className="type-body pt-5.5 text-muted">
            Carregando contas…
          </p>
        )}

        {accounts.isError && (
          <div role="alert" className="flex flex-col items-start gap-3 pt-5.5">
            <p className="type-body">Não foi possível carregar as contas.</p>
            <Button onClick={() => void accounts.refetch()}>Tentar de novo</Button>
          </div>
        )}

        {accounts.isSuccess && (
          <AccountsList
            accounts={accounts.data}
            newAccountButton={newAccountButton}
            onSelect={selectAccount}
            onUnarchive={(account) =>
              unarchive.mutate({ id: account.id, payload: { archived: false } })
            }
            unarchivePending={unarchive.isPending}
            unarchiveError={unarchive.isError}
          />
        )}
      </section>

      <AccountFormDialog
        open={form.open}
        target={form.target}
        formKey={form.key}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
      />
    </>
  );
}

type AccountsListProps = {
  accounts: Account[];
  newAccountButton: ReactNode;
  onSelect: (account: Account) => void;
  onUnarchive: (account: Account) => void;
  unarchivePending: boolean;
  unarchiveError: boolean;
};

function AccountsList({
  accounts,
  newAccountButton,
  onSelect,
  onUnarchive,
  unarchivePending,
  unarchiveError,
}: AccountsListProps) {
  const groups = groupActiveAccounts(accounts);
  const archived = accounts.filter((account) => account.archived);

  return (
    <>
      {groups.length > 0 ? (
        <AccountGroups groups={groups} onSelect={onSelect} />
      ) : (
        // Estado vazio simples; o do design entra na T11
        <div className="flex flex-col items-start gap-3 pt-5.5">
          <p className="type-body">Nenhuma conta cadastrada ainda.</p>
          {newAccountButton}
        </div>
      )}

      {archived.length > 0 && (
        <ArchivedAccounts
          accounts={archived}
          onSelect={onSelect}
          onUnarchive={onUnarchive}
          pending={unarchivePending}
          error={unarchiveError}
        />
      )}
    </>
  );
}
