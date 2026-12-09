'use client';

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

type TransactionDetailPanelProps = {
  // Muda ao abrir outra transação: o foco vai de novo para o painel
  transactionId: string;
  onRequestClose: () => void;
  children: ReactNode;
};

// Desktop: a coluna à direita do extrato, presa no topo enquanto a lista rola
export function TransactionDetailPanel({
  transactionId,
  onRequestClose,
  children,
}: TransactionDetailPanelProps) {
  const ref = useRef<HTMLElement>(null);

  // Quem abriu pelo teclado continua dentro do painel
  useEffect(() => {
    ref.current?.focus();
  }, [transactionId]);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onRequestClose();
  }

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-label="Detalhes da transação"
      onKeyDown={handleKeyDown}
      className="sticky top-0 h-dvh w-85 flex-none overflow-y-auto border-l border-line outline-none"
    >
      {children}
    </aside>
  );
}
