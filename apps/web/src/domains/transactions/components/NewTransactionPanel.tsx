'use client';

import { useEffect, useRef } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import type { Tag } from '@/domains/tags/services/tags';
import { MobileNewTransactionForm } from '@/domains/transactions/components/MobileNewTransactionForm';
import { NewTransactionForm } from '@/domains/transactions/components/NewTransactionForm';
import { useNewTransactionForm } from '@/domains/transactions/hooks/useNewTransactionForm';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

// O mesmo md da moldura: abaixo dele, a tela cheia com teclado
const DESKTOP_QUERY = '(min-width: 768px)';

type NewTransactionPanelProps = {
  // Só as ativas, na ordem da tela de Contas
  accounts: Account[];
  categories: Category[];
  // As tags do usuário, para sugerir no campo
  knownTags: Tag[];
  initialAccountId: string;
  titleId: string;
  createAnother: boolean;
  onCreateAnotherChange: (value: boolean) => void;
  onClose: () => void;
};

// Um estado de formulário para os dois layouts; montado a cada abertura do modal
export function NewTransactionPanel({
  accounts,
  categories,
  knownTags,
  initialAccountId,
  titleId,
  createAnother,
  onCreateAnotherChange,
  onClose,
}: NewTransactionPanelProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY, true);
  const amountRef = useRef<HTMLInputElement>(null);
  const focusAmount = () => amountRef.current?.focus();
  const form = useNewTransactionForm({
    initialAccountId,
    // O artboard mobile não tem "Criar outra": lá, salvar sempre fecha
    createAnother: isDesktop && createAnother,
    onClose,
    onSavedAgain: focusAmount,
  });

  // O <dialog> só abre no efeito do pai, depois deste: espera o próximo quadro para focar
  useEffect(() => {
    const frame = requestAnimationFrame(focusAmount);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!isDesktop) {
    return (
      <MobileNewTransactionForm
        form={form}
        accounts={accounts}
        categories={categories}
        knownTags={knownTags}
        titleId={titleId}
        onCancel={onClose}
      />
    );
  }

  return (
    <NewTransactionForm
      form={form}
      accounts={accounts}
      categories={categories}
      knownTags={knownTags}
      titleId={titleId}
      amountRef={amountRef}
      createAnother={createAnother}
      onCreateAnotherChange={onCreateAnotherChange}
      onCancel={onClose}
    />
  );
}
