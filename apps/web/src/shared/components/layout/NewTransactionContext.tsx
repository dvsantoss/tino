'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type NewTransactionContextValue = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

const NewTransactionContext = createContext<NewTransactionContextValue | null>(null);

// Só o aberto/fechado do modal: quem desenha o formulário é o domínio de transações
export function NewTransactionProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  // Funções estáveis: quem as usa num efeito (o atalho, o fechar ao navegar) não refaz o efeito
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const value = useMemo(() => ({ isOpen, open, close }), [isOpen, open, close]);

  return <NewTransactionContext value={value}>{children}</NewTransactionContext>;
}

export function useNewTransaction(): NewTransactionContextValue {
  const context = useContext(NewTransactionContext);
  if (!context) throw new Error('useNewTransaction precisa do NewTransactionProvider');
  return context;
}
