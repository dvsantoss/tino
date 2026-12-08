'use client';

import { useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';

import { cn } from '@/shared/utils/cn';

export type DialogProps = {
  open: boolean;
  // Chamado quando o diálogo fecha, inclusive pelo Esc
  onClose: () => void;
  // Esc (ou o voltar do Android): preventDefault mantém aberto, para perguntar antes de fechar
  onCancel?: (event: SyntheticEvent<HTMLDialogElement>) => void;
  labelledBy: string;
  className?: string;
  children: ReactNode;
};

// <dialog> nativo em modo modal: o navegador deixa o fundo inerte, fecha no Esc e devolve o foco
export function Dialog({ open, onClose, onCancel, labelledBy, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    // Fechar pelo close() (e não desmontando) é o que faz o foco voltar a quem abriu
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={onCancel}
      className={cn(
        'm-auto w-full max-w-150 border border-line bg-paper p-0 text-ink backdrop:bg-ink/42',
        'max-md:h-dvh max-md:max-h-none max-md:max-w-none max-md:border-0',
        className,
      )}
    >
      {children}
    </dialog>
  );
}
