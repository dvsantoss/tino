'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useState, type ReactNode } from 'react';

import { useAccounts } from '@/domains/accounts/hooks/useAccounts';
import { useCategories } from '@/domains/categories/hooks/useCategories';
import { useTags } from '@/domains/tags/hooks/useTags';
import { NewTransactionPanel } from '@/domains/transactions/components/NewTransactionPanel';
import {
  activeAccountsInOrder,
  readLastAccountId,
  suggestAccountId,
} from '@/domains/transactions/utils/default-account';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { DialogHeader } from '@/shared/components/DialogHeader';
import { useNewTransaction } from '@/shared/components/layout/NewTransactionContext';
import { useKeyboardShortcut } from '@/shared/hooks/useKeyboardShortcut';

export const NO_ACCOUNT_MESSAGE = 'Crie uma conta antes de lançar transações.';

// Montado uma vez na moldura: abre pelo botão das topbars, pelo + da tab bar e pela tecla N
export function NewTransactionHost() {
  const { isOpen, open, close } = useNewTransaction();
  const titleId = useId();
  // Lembrado enquanto a página estiver aberta, entre uma abertura e outra
  const [createAnother, setCreateAnother] = useState(false);
  const pathname = usePathname();

  useKeyboardShortcut('n', open);

  // Um link de dentro do modal (Criar conta, Criar categoria) leva para outra tela: fecha junto
  useEffect(() => {
    close();
  }, [pathname, close]);

  return (
    <Dialog open={isOpen} onClose={close} labelledBy={titleId}>
      {/* Desmonta ao fechar: cada abertura começa com o formulário limpo */}
      {isOpen && (
        <NewTransactionContent
          titleId={titleId}
          createAnother={createAnother}
          onCreateAnotherChange={setCreateAnother}
          onClose={close}
        />
      )}
    </Dialog>
  );
}

type NewTransactionContentProps = {
  titleId: string;
  createAnother: boolean;
  onCreateAnotherChange: (value: boolean) => void;
  onClose: () => void;
};

function NewTransactionContent({
  titleId,
  createAnother,
  onCreateAnotherChange,
  onClose,
}: NewTransactionContentProps) {
  const accounts = useAccounts();
  const categories = useCategories();
  // Só sugestões: sem elas, o campo ainda cria tags pelo nome
  const tags = useTags();

  if (accounts.isPending || categories.isPending) {
    return (
      <StateMessage titleId={titleId} onClose={onClose}>
        <p role="status" className="type-body text-muted">
          Carregando…
        </p>
      </StateMessage>
    );
  }

  if (accounts.isError || categories.isError) {
    return (
      <StateMessage titleId={titleId} onClose={onClose}>
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar suas contas e categorias.</p>
          <Button
            onClick={() => {
              if (accounts.isError) void accounts.refetch();
              if (categories.isError) void categories.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      </StateMessage>
    );
  }

  const activeAccounts = activeAccountsInOrder(accounts.data);
  if (activeAccounts.length === 0) {
    return (
      <StateMessage titleId={titleId} onClose={onClose}>
        <p className="type-body text-prose">
          {NO_ACCOUNT_MESSAGE}{' '}
          <Link href="/contas" className="focus-ring underline">
            Criar conta
          </Link>
        </p>
      </StateMessage>
    );
  }

  return (
    <NewTransactionPanel
      accounts={activeAccounts}
      categories={categories.data}
      knownTags={tags.data ?? []}
      initialAccountId={suggestAccountId(accounts.data, readLastAccountId())}
      titleId={titleId}
      createAnother={createAnother}
      onCreateAnotherChange={onCreateAnotherChange}
      onClose={onClose}
    />
  );
}

function StateMessage({
  titleId,
  onClose,
  children,
}: {
  titleId: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <DialogHeader title="Nova transação" titleId={titleId} onCancel={onClose} />
      <div className="px-5 py-6 md:px-6">{children}</div>
    </div>
  );
}
