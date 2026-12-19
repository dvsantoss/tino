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
  // lg: o modal de cópia de orçamento (760px); xl: a conferência da importação (1180px).
  // O cn não resolve max-w conflitantes
  size?: 'md' | 'lg' | 'xl';
  className?: string;
  children: ReactNode;
};

// <dialog> nativo em modo modal: o navegador deixa o fundo inerte, fecha no Esc e devolve o foco
const SIZE_CLASSES = { md: 'max-w-150', lg: 'max-w-190', xl: 'max-w-295' } as const;

export function Dialog({
  open,
  onClose,
  onCancel,
  labelledBy,
  size = 'md',
  className,
  children,
}: DialogProps) {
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
        'm-auto w-full border border-line bg-paper p-0 text-ink backdrop:bg-ink/42',
        SIZE_CLASSES[size],
        'max-md:h-dvh max-md:max-h-none max-md:max-w-none max-md:border-0',
        className,
      )}
    >
      {children}
    </dialog>
  );
}
