'use client';

import { useState } from 'react';

import {
  AccountFormDialog,
  type AccountFormTarget,
} from '@/domains/accounts/components/AccountFormDialog';
import { AccountGroups } from '@/domains/accounts/components/AccountGroups';
import { AccountsEmptyState } from '@/domains/accounts/components/AccountsEmptyState';
import { ArchivedAccounts } from '@/domains/accounts/components/ArchivedAccounts';
import { AssetComposition } from '@/domains/accounts/components/AssetComposition';
import { NetWorthSummary } from '@/domains/accounts/components/NetWorthSummary';
import { useUpdateAccount } from '@/domains/accounts/hooks/useAccountMutations';
import { useAccounts } from '@/domains/accounts/hooks/useAccounts';
import { useNetWorthHistory } from '@/domains/accounts/hooks/useNetWorthHistory';
import type { Account, NetWorthPoint } from '@/domains/accounts/services/accounts';
import { groupActiveAccounts } from '@/domains/accounts/utils/account-groups';
import { Button } from '@/shared/components/Button';
import { PlusIcon } from '@/shared/components/icons';
import { Topbar } from '@/shared/components/layout/Topbar';

export function AccountsScreen() {
  const accounts = useAccounts();
  const history = useNetWorthHistory();
  const isError = accounts.isError || history.isError;
  const isPending = !isError && (accounts.isPending || history.isPending);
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

      {isPending && (
        <p role="status" className="type-body px-5 pt-7.5 text-muted md:px-8">
          Carregando contas…
        </p>
      )}

      {isError && (
        <div role="alert" className="flex flex-col items-start gap-3 px-5 pt-7.5 md:px-8">
          <p className="type-body">Não foi possível carregar as contas.</p>
          <Button
            onClick={() => {
              void accounts.refetch();
              void history.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {accounts.isSuccess && history.isSuccess && (
        <AccountsContent
          accounts={accounts.data}
          history={history.data}
          onCreate={() => openForm({ mode: 'create' })}
          onSelect={selectAccount}
          onUnarchive={(account) =>
            unarchive.mutate({ id: account.id, payload: { archived: false } })
          }
          unarchivePending={unarchive.isPending}
          unarchiveError={unarchive.isError}
        />
      )}

      <AccountFormDialog
        open={form.open}
        target={form.target}
        formKey={form.key}
        onClose={() => setForm((current) => ({ ...current, open: false }))}
      />
    </>
  );
}

type AccountsContentProps = {
  accounts: Account[];
  history: NetWorthPoint[];
  onCreate: () => void;
  onSelect: (account: Account) => void;
  onUnarchive: (account: Account) => void;
  unarchivePending: boolean;
  unarchiveError: boolean;
};

function AccountsContent({
  accounts,
  history,
  onCreate,
  onSelect,
  onUnarchive,
  unarchivePending,
  unarchiveError,
}: AccountsContentProps) {
  const groups = groupActiveAccounts(accounts);
  const archived = accounts.filter((account) => account.archived);

  const archivedSection = archived.length > 0 && (
    <ArchivedAccounts
      accounts={archived}
      onSelect={onSelect}
      onUnarchive={onUnarchive}
      pending={unarchivePending}
      error={unarchiveError}
    />
  );

  if (groups.length === 0) {
    return (
      <>
        <AccountsEmptyState onCreate={onCreate} />
        <section aria-label="Lista de contas" className="px-5 pb-7 md:px-8">
          {archivedSection}
        </section>
      </>
    );
  }

  return (
    <>
      <NetWorthSummary accounts={accounts} history={history} />

      <div className="flex flex-wrap gap-px bg-line">
        <section
          aria-label="Lista de contas"
          className="flex-[2_1_620px] bg-paper px-5 pt-2 pb-7 md:px-8"
        >
          <AccountGroups groups={groups} onSelect={onSelect} />
          {archivedSection}
        </section>

        <aside className="flex-[1_1_340px] bg-paper px-5 pt-7.5 pb-7 md:px-8">
          <AssetComposition accounts={accounts} />
        </aside>
      </div>
    </>
  );
}
