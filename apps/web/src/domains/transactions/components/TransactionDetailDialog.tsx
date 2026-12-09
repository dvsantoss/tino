'use client';

import type { ReactNode } from 'react';

import { Dialog } from '@/shared/components/Dialog';

type TransactionDetailDialogProps = {
  open: boolean;
  titleId: string;
  onRequestClose: () => void;
  // O diálogo fechou (a URL já não tem a transação)
  onClosed: () => void;
  children: ReactNode;
};

// Celular: o detalhe em tela cheia; o Esc passa pela mesma pergunta do "Voltar"
export function TransactionDetailDialog({
  open,
  titleId,
  onRequestClose,
  onClosed,
  children,
}: TransactionDetailDialogProps) {
  return (
    <Dialog
      open={open}
      labelledBy={titleId}
      onClose={onClosed}
      onCancel={(event) => {
        event.preventDefault();
        onRequestClose();
      }}
      className="overflow-y-auto"
    >
      {children}
    </Dialog>
  );
}
